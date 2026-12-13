import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { StatusBadge } from '../../components/admin/AdminUI'
import { useAdminData } from '../../context/useAdminData'
import { adminApi } from '../../services/api'
import type { Order, Product } from '../../types'

const PERIODS = [
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '365', label: 'This year' },
  { value: 'all', label: 'All time' },
]

const LOW_STOCK_THRESHOLD = 10
const TOP_PRODUCT_LIMIT = 5
const ALERT_LIMIT = 5
const RECENT_ORDER_LIMIT = 5

const money = (value: number): string =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(value)

const moneyDetailed = (value: number): string =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value)

const revenueOf = (orders: Order[]): number =>
  orders
    .filter((order) => order.status !== 'Refunded' && order.status !== 'Cancelled')
    .reduce((sum, order) => sum + order.total, 0)

const withinDays = (order: Order, from: number, to: number): boolean => {
  const time = new Date(order.createdAt).getTime()
  return time >= from && time <= to
}

const currentTime = (): number => Date.now()

interface SalesEntry {
  productId: string
  name: string
  image: string
  units: number
  revenue: number
}

interface TopProduct extends SalesEntry {
  stock: number
  trend: number | null
  isNew: boolean
}

interface TrendCellProps {
  trend: number | null
  isNew: boolean
  enabled: boolean
}

const TrendCell = ({ trend, isNew, enabled }: TrendCellProps) => {
  if (!enabled) {
    return <span className="font-body text-body-sm text-light-on-surface-variant" aria-label="Not available">—</span>
  }

  if (isNew) {
    return (
      <span className="inline-flex items-center gap-0.5 font-label text-label-sm text-light-primary tabular-nums">
        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">trending_up</span>
        New
      </span>
    )
  }

  if (trend === null) {
    return <span className="font-body text-body-sm text-light-on-surface-variant">—</span>
  }

  const rounded = Math.round(trend)
  if (rounded === 0) {
    return (
      <span className="inline-flex items-center gap-0.5 font-label text-label-sm text-light-on-surface-variant tabular-nums">
        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">trending_flat</span>
        0%
      </span>
    )
  }

  const positive = rounded > 0
  return (
    <span
      className={`inline-flex items-center gap-0.5 font-label text-label-sm tabular-nums ${
        positive ? 'text-light-primary' : 'text-light-error'
      }`}
    >
      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
        {positive ? 'trending_up' : 'trending_down'}
      </span>
      {positive ? '+' : ''}{rounded}%
    </span>
  )
}

export default function AdminOverview() {
  const { orders, customers, products, categories, inventoryMovements } = useAdminData()
  const [period, setPeriod] = useState('30')
  const [subscriberCount, setSubscriberCount] = useState<number | null>(null)

  useEffect(() => {
    let active = true
    adminApi
      .getNewsletter()
      .then((summary) => {
        if (active) setSubscriberCount(summary.total)
      })
      .catch(() => {
        if (active) setSubscriberCount(null)
      })
    return () => {
      active = false
    }
  }, [])

  const metrics = useMemo(() => {
    const now = currentTime()
    const days = period === 'all' ? null : Number(period)
    const start = days ? now - days * 86_400_000 : 0
    const previousStart = days ? now - days * 2 * 86_400_000 : 0
    const previousEnd = days ? start : 0

    const current = days ? orders.filter((order) => withinDays(order, start, now)) : orders
    const previous = days ? orders.filter((order) => withinDays(order, previousStart, previousEnd)) : []

    const revenue = revenueOf(current)
    const orderCount = current.length
    const paidOrderCount = current.filter((order) => order.status !== 'Refunded' && order.status !== 'Cancelled').length
    const aov = paidOrderCount > 0 ? revenue / paidOrderCount : 0
    const prevRevenue = revenueOf(previous)
    const revenueDelta = prevRevenue > 0 ? ((revenue - prevRevenue) / prevRevenue) * 100 : 0
    const orderDelta = previous.length > 0 ? ((orderCount - previous.length) / previous.length) * 100 : 0

    const categoryTotals = new Map<string, number>()
    current
      .filter((order) => order.status !== 'Refunded' && order.status !== 'Cancelled')
      .forEach((order) => {
        order.items.forEach((item) => {
          const product = products.find((entry) => entry.id === item.productId)
          const key = product?.category ?? 'unknown'
          categoryTotals.set(key, (categoryTotals.get(key) ?? 0) + item.lineTotal)
        })
      })
    const categorySum = [...categoryTotals.values()].reduce((sum, value) => sum + value, 0)
    const breakdown = categories
      .map((category) => {
        const value = categoryTotals.get(category.slug) ?? 0
        return { name: category.title, value, percent: categorySum > 0 ? Math.round((value / categorySum) * 100) : 0 }
      })
      .sort((a, b) => b.value - a.value)

    const productById = new Map(products.map((product) => [product.id, product]))
    const productByName = new Map(products.map((product) => [product.name.trim().toLowerCase(), product]))

    const aggregateSales = (list: Order[]): Map<string, SalesEntry> => {
      const totals = new Map<string, SalesEntry>()
      list
        .filter((order) => order.status !== 'Refunded' && order.status !== 'Cancelled')
        .forEach((order) => {
          order.items.forEach((item) => {
            const product =
              productById.get(item.productId) ??
              productByName.get(item.name.trim().toLowerCase())
            const key = product?.id ?? item.productId ?? item.name
            const entry = totals.get(key) ?? {
              productId: key,
              name: product?.name ?? item.name,
              image: product?.image ?? item.image,
              units: 0,
              revenue: 0,
            }
            entry.units += item.qty
            entry.revenue += item.lineTotal
            if (product) {
              entry.name = product.name
              entry.image = product.image
            }
            totals.set(key, entry)
          })
        })
      return totals
    }

    const currentSales = aggregateSales(current)
    const previousSales = aggregateSales(previous)
    const topSelling: TopProduct[] = [...currentSales.values()]
      .map((entry) => {
        const previousUnits = previousSales.get(entry.productId)?.units ?? 0
        const product: Product | undefined = productById.get(entry.productId)
        return {
          ...entry,
          stock: product?.stock ?? 0,
          trend: previousUnits > 0 ? ((entry.units - previousUnits) / previousUnits) * 100 : null,
          isNew: Boolean(days) && previousUnits === 0 && entry.units > 0,
        }
      })
      .sort((a, b) => b.units - a.units || b.revenue - a.revenue)
      .slice(0, TOP_PRODUCT_LIMIT)

    const recent = [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, RECENT_ORDER_LIMIT)

    return {
      revenue,
      orderCount,
      aov,
      customers: customers.length,
      activeCustomers: customers.filter((customer) => customer.status === 'Active').length,
      revenueDelta,
      orderDelta,
      breakdown,
      categorySum,
      topSelling,
      trendEnabled: Boolean(days),
      recent,
    }
  }, [orders, customers, products, categories, period])

  const inventoryAlerts = useMemo(() => {
    const recentlyRestocked = new Set(
      inventoryMovements
        .filter((movement) => {
          if (movement.type !== 'in') return false
          const time = new Date(movement.createdAt).getTime()
          return Number.isFinite(time) && currentTime() - time <= 7 * 86_400_000
        })
        .map((movement) => movement.productId),
    )

    const flagged = products
      .filter((product) => product.stock <= LOW_STOCK_THRESHOLD)
      .sort((a, b) => a.stock - b.stock || a.name.localeCompare(b.name))

    return {
      total: flagged.length,
      out: flagged.filter((product) => product.stock <= 0).length,
      items: flagged.slice(0, ALERT_LIMIT).map((product) => ({
        product,
        restocked: recentlyRestocked.has(product.id),
      })),
    }
  }, [inventoryMovements, products])

  const stats = [
    {
      label: 'Total Revenue',
      value: money(metrics.revenue),
      hint: `${metrics.revenueDelta >= 0 ? '+' : ''}${metrics.revenueDelta.toFixed(1)}% vs previous`,
      icon: 'payments',
      tone: metrics.revenueDelta >= 0 ? 'positive' : 'negative',
      trendIcon: metrics.revenueDelta >= 0 ? 'trending_up' : 'trending_down',
    },
    {
      label: 'Orders',
      value: metrics.orderCount.toLocaleString(),
      hint: `${metrics.orderDelta >= 0 ? '+' : ''}${metrics.orderDelta.toFixed(1)}% vs previous`,
      icon: 'receipt_long',
      tone: metrics.orderDelta >= 0 ? 'positive' : 'negative',
      trendIcon: metrics.orderDelta >= 0 ? 'trending_up' : 'trending_down',
    },
    {
      label: 'Customers',
      value: metrics.customers.toLocaleString(),
      hint: `${metrics.activeCustomers} active accounts`,
      icon: 'group',
      tone: 'neutral',
      trendIcon: 'group',
    },
    {
      label: 'Avg. Order Value',
      value: moneyDetailed(metrics.aov),
      hint: 'Per non-refunded order',
      icon: 'analytics',
      tone: 'neutral',
      trendIcon: 'trending_flat',
    },
  ]

  return (
    <>
      <header className="bg-light-surface border-b border-light-outline-variant/40 px-page-margin py-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface">Dashboard Overview</h1>
            <p className="font-body text-body-sm text-light-on-surface-variant">Monitor your store performance and business activities.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div
              className="flex items-center gap-2 rounded-full border border-light-outline-variant/60 bg-hero-tint px-4 py-2"
              aria-label="Newsletter subscribers"
            >
              <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">mail</span>
              <span className="font-label text-label-md text-light-on-surface-variant">Newsletter Subscribers</span>
              <span className="font-title text-title-md text-light-primary tabular-nums">
                {subscriberCount === null ? '—' : subscriberCount.toLocaleString()}
              </span>
            </div>
            <select
              aria-label="Date range filter"
              value={period}
              onChange={(event) => setPeriod(event.target.value)}
              className="rounded-full border border-light-outline-variant bg-light-surface px-4 py-2 pr-8 font-label text-label-md text-light-on-surface focus:border-light-primary focus:ring-0"
            >
              {PERIODS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
        <section aria-label="Key metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-lg">
          {stats.map((stat) => (
            <article
              key={stat.label}
              className="flex h-full flex-col justify-between gap-3 rounded-lg border border-light-outline-variant/40 bg-light-surface p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-md text-light-on-surface-variant">{stat.label}</span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-default bg-hero-tint text-light-primary" aria-hidden="true">
                  <span className="material-symbols-outlined text-[18px]">{stat.icon}</span>
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="font-title text-title-lg text-light-on-surface tabular-nums">{stat.value}</span>
                <span
                  className={`inline-flex w-fit items-center gap-0.5 rounded-full px-2 py-0.5 font-label text-label-sm tabular-nums ${
                    stat.tone === 'negative'
                      ? 'bg-light-error/10 text-light-error'
                      : stat.tone === 'positive'
                        ? 'bg-light-secondary-container text-light-on-secondary-container'
                        : 'bg-light-surface-container text-light-on-surface-variant'
                  }`}
                >
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">{stat.trendIcon}</span>
                  {stat.hint}
                </span>
              </div>
            </article>
          ))}
        </section>

        <section aria-label="Product performance and inventory alerts" className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-lg items-stretch">
          <article className="xl:col-span-8 rounded-lg border border-light-outline-variant/40 bg-light-surface overflow-hidden flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-light-outline-variant/60 px-5 py-4">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface">Top Selling Products</h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">Units sold, revenue, and stock health</p>
              </div>
              <Link to="/admin/products" className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary no-underline hover:underline">
                View products
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span>
              </Link>
            </div>

            {metrics.topSelling.length === 0 ? (
              <p className="flex flex-1 items-center justify-center px-5 py-10 text-center font-body text-body-md text-light-on-surface-variant">
                No product sales in this period yet.
              </p>
            ) : (
              <div className="flex-1 overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-light-outline-variant/60 bg-light-surface-container-low font-label text-label-sm text-light-on-surface-variant">
                      <th className="px-5 py-2.5 font-semibold">Product</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Units Sold</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Revenue</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Stock</th>
                      <th className="px-5 py-2.5 font-semibold">Trend</th>
                    </tr>
                  </thead>
                  <tbody>
                    {metrics.topSelling.map((product) => (
                      <tr key={product.productId} className="border-b border-light-outline-variant/30 last:border-b-0">
                        <td className="px-5 py-2.5">
                          <div className="flex items-center gap-2.5">
                            {product.image ? (
                              <img
                                src={product.image}
                                alt=""
                                loading="lazy"
                                className="h-9 w-9 shrink-0 rounded-default border border-light-outline-variant/40 bg-light-surface-container-low object-contain p-0.5"
                              />
                            ) : (
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-default bg-light-surface-container-low text-light-on-surface-variant" aria-hidden="true">
                                <span className="material-symbols-outlined text-[16px]">image</span>
                              </span>
                            )}
                            <span className="min-w-0 max-w-[220px] truncate font-label text-label-lg text-light-on-surface" title={product.name}>
                              {product.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-right font-body text-body-md text-light-on-surface tabular-nums">{product.units}</td>
                        <td className="px-4 py-2.5 text-right font-title text-title-md text-light-on-surface tabular-nums">{moneyDetailed(product.revenue)}</td>
                        <td
                          className={`px-4 py-2.5 text-right font-body text-body-md tabular-nums ${
                            product.stock <= 0
                              ? 'text-light-error'
                              : product.stock <= LOW_STOCK_THRESHOLD
                                ? 'text-rating-star'
                                : 'text-light-on-surface-variant'
                          }`}
                        >
                          {product.stock}
                        </td>
                        <td className="px-5 py-2.5">
                          <TrendCell trend={product.trend} isNew={product.isNew} enabled={metrics.trendEnabled} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </article>

          <article aria-label="Inventory alerts" className="xl:col-span-4 rounded-lg border border-light-outline-variant/40 bg-light-surface p-5 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface">Inventory Alerts</h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {inventoryAlerts.total > 0
                    ? `${inventoryAlerts.total} item${inventoryAlerts.total === 1 ? '' : 's'} at or below ${LOW_STOCK_THRESHOLD} units`
                    : 'Stock synced from inventory'}
                </p>
              </div>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-default bg-light-surface-container text-light-error" aria-hidden="true">
                <span className="material-symbols-outlined text-[18px]">{inventoryAlerts.total > 0 ? 'warning' : 'check_circle'}</span>
              </span>
            </div>

            {inventoryAlerts.items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-default bg-light-secondary-container/40 px-4 py-6 text-center">
                <span className="material-symbols-outlined text-[28px] text-light-primary" aria-hidden="true">verified</span>
                <span className="font-label text-label-md text-light-on-surface">All stock levels are healthy</span>
                <span className="font-body text-body-sm text-light-on-surface-variant">No products need restocking right now.</span>
              </div>
            ) : (
              <ul className="flex flex-1 flex-col gap-2.5">
                {inventoryAlerts.items.map(({ product, restocked }) => {
                  const out = product.stock <= 0
                  return (
                    <li key={product.id} className="flex items-center justify-between gap-3 rounded-default bg-light-surface-container-low p-3">
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate font-label text-label-md text-light-on-surface" title={product.name}>{product.name}</span>
                        <span className={`font-body text-body-sm ${out ? 'text-light-error' : 'text-light-on-surface-variant'}`}>
                          {out
                            ? 'Out of stock — restock now'
                            : restocked
                              ? 'Low stock · restocked recently'
                              : `Low stock · threshold ${LOW_STOCK_THRESHOLD} units`}
                        </span>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 font-label text-label-sm tabular-nums ${
                          out
                            ? 'bg-light-error text-light-on-error'
                            : 'bg-light-surface-container-high text-light-on-surface'
                        }`}
                      >
                        {product.stock} left
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}

            <div className="flex items-center justify-between gap-2 border-t border-light-outline-variant/40 pt-3">
              <Link to="/admin/inventory" className="inline-flex items-center gap-1 font-label text-label-md text-light-primary no-underline hover:underline">
                View Inventory
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
              </Link>
              {inventoryAlerts.out > 0 && (
                <span className="font-label text-label-sm text-light-error tabular-nums">{inventoryAlerts.out} out of stock</span>
              )}
            </div>
          </article>
        </section>

        <section className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-lg items-start">
          <div className="xl:col-span-8 rounded-lg bg-light-surface border border-light-outline-variant/40 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface">Recent Orders</h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">Latest activity across the store</p>
              </div>
              <Link to="/admin/orders" className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary no-underline hover:underline">
                View all
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span>
              </Link>
            </div>
            {metrics.recent.length === 0 ? (
              <p className="py-6 text-center font-body text-body-md text-light-on-surface-variant">No orders yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="text-left font-label text-label-sm text-light-on-surface-variant">
                      <th className="py-2 pr-4 font-semibold">Order</th>
                      <th className="py-2 pr-4 font-semibold">Customer</th>
                      <th className="py-2 pr-4 font-semibold text-right">Total</th>
                      <th className="py-2 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {metrics.recent.map((order) => (
                      <tr key={order.id} className="border-t border-light-outline-variant/30 font-body text-body-md text-light-on-surface">
                        <td className="py-2.5 pr-4 font-mono text-mono-sm">{order.id}</td>
                        <td className="py-2.5 pr-4">{order.customer.fullName}</td>
                        <td className="py-2.5 pr-4 text-right tabular-nums">{moneyDetailed(order.total)}</td>
                        <td className="py-2.5"><StatusBadge value={order.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="xl:col-span-4 rounded-lg bg-light-surface border border-light-outline-variant/40 p-5 flex flex-col gap-4">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">Sales by Category</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">Percentage contribution by category</p>
            </div>
            {metrics.categorySum === 0 ? (
              <p className="py-4 text-center font-body text-body-sm text-light-on-surface-variant">No category sales in this period.</p>
            ) : (
              metrics.breakdown.map((item) => (
                <div key={item.name} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between font-body text-body-sm text-light-on-surface">
                    <span>{item.name}</span>
                    <span className="tabular-nums">{item.percent}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-light-surface-container overflow-hidden">
                    <div className="h-full rounded-full bg-light-primary transition-all" style={{ width: `${item.percent}%` }} />
                  </div>
                  <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">{moneyDetailed(item.value)}</span>
                </div>
              ))
            )}
            <div className="mt-auto flex items-center justify-between border-t border-light-outline-variant/40 pt-3 font-body text-body-sm text-light-on-surface-variant">
              <span>Catalog</span>
              <span>{products.length} products · {categories.length} categories</span>
            </div>
          </div>
        </section>
      </main>
    </>
  )
}
