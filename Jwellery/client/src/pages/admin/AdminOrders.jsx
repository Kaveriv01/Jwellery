import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { Search, Eye, ShoppingCart, Calendar, CreditCard } from 'lucide-react';
import { orderService } from '../../services/orderService';
import { formatPrice, formatDate } from '../../lib/utils';
import { ORDER_STATUSES } from '../../constants';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from "@/components/ui/table";

const PAYMENT_STATUSES = ['paid', 'pending', 'failed', 'refunded'];

export default function AdminOrders() {
  const [status, setStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [dateRange, setDateRange] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const limit = 10;

  const startDate = useMemo(() => {
    if (dateRange === 'all') return '';
    const d = new Date();
    if (dateRange === 'today') {
      d.setHours(0, 0, 0, 0);
      return d.toISOString();
    }
    const days = dateRange === '7d' ? 7 : 30;
    d.setDate(d.getDate() - days);
    return d.toISOString();
  }, [dateRange]);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-orders', status, paymentStatus, dateRange, search, page],
    queryFn: () =>
      orderService
        .getAllOrders({ status, paymentStatus, startDate, search, page, limit })
        .then((r) => r.data),
    keepPreviousData: true,
  });

  const orders = data?.orders || [];
  const pagination = data?.pagination || {};
  const totalCount = pagination.total ?? orders.length;

  const getOrderStatusBadge = (orderStatus) => {
    switch (orderStatus?.toLowerCase()) {
      case 'delivered':
        return <Badge variant="success">Delivered</Badge>;
      case 'shipped':
        return <Badge variant="info">Shipped</Badge>;
      case 'packed':
      case 'processing':
        return <Badge variant="gold" className="capitalize">{orderStatus}</Badge>;
      case 'confirmed':
        return <Badge variant="secondary">Confirmed</Badge>;
      case 'cancelled':
      case 'refunded':
        return <Badge variant="destructive" className="capitalize">{orderStatus}</Badge>;
      default:
        return <Badge variant="outline" className="uppercase">{orderStatus || 'Pending'}</Badge>;
    }
  };

  const getPaymentStatusBadge = (payStatus) => {
    switch (payStatus?.toLowerCase()) {
      case 'paid':
        return <Badge variant="success" className="text-[10px]">PAID</Badge>;
      case 'failed':
        return <Badge variant="destructive" className="text-[10px]">FAILED</Badge>;
      case 'refunded':
        return <Badge variant="secondary" className="text-[10px]">REFUNDED</Badge>;
      default:
        return <Badge variant="warning" className="text-[10px]">PENDING</Badge>;
    }
  };

  const formatProductsSummary = (items = []) => {
    if (!items.length) return '—';
    const first = items[0]?.name || items[0]?.product?.name || 'Jewellery Piece';
    return items.length > 1 ? `${first} +${items.length - 1} more` : first;
  };

  return (
    <>
      <Helmet><title>Orders — Tarini Admin</title></Helmet>

      <div className="space-y-6 max-w-7xl mx-auto">
        <AdminPageHeader
          title="Orders"
          subtitle="Search, filter, and manage customer orders and delivery statuses."
          badge={`${totalCount} Orders`}
          breadcrumbs={[
            { label: 'Dashboard', href: '/admin' },
            { label: 'Orders' },
          ]}
        />

        {/* Filters Toolbar */}
        <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-4 shadow-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
            <div className="relative sm:col-span-2 lg:col-span-1">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#777078]" />
              <Input
                type="text"
                placeholder="Order ID, customer, phone..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="pl-9 h-10 bg-[#FAF8F5] border-[#EAE3DB] text-xs text-[#24171A] rounded-xl focus-visible:ring-[#C69B45]"
              />
            </div>

            <Select
              value={status || '__all__'}
              onValueChange={(val) => {
                setStatus(val === '__all__' ? '' : val);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-10 bg-[#FAF8F5] border-[#EAE3DB] text-xs rounded-xl">
                <SelectValue placeholder="All Order Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All Order Statuses</SelectItem>
                {ORDER_STATUSES.map((s) => (
                  <SelectItem key={s} value={s} className="capitalize">
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={paymentStatus || '__all__'}
              onValueChange={(val) => {
                setPaymentStatus(val === '__all__' ? '' : val);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-10 bg-[#FAF8F5] border-[#EAE3DB] text-xs rounded-xl">
                <div className="flex items-center gap-1.5">
                  <CreditCard size={13} className="text-[#777078]" />
                  <SelectValue placeholder="All Payment Statuses" />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All Payment Statuses</SelectItem>
                {PAYMENT_STATUSES.map((p) => (
                  <SelectItem key={p} value={p} className="capitalize">
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={dateRange}
              onValueChange={(val) => {
                setDateRange(val);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-10 bg-[#FAF8F5] border-[#EAE3DB] text-xs rounded-xl">
                <div className="flex items-center gap-1.5">
                  <Calendar size={13} className="text-[#777078]" />
                  <SelectValue placeholder="Date Range" />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Dates</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="7d">Last 7 Days</SelectItem>
                <SelectItem value="30d">Last 30 Days</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </Card>

        {/* Orders Table Card */}
        <Card className="border border-[#EAE3DB] bg-white rounded-2xl overflow-hidden shadow-xs">
          {isLoading ? (
            <div className="p-8 space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="skeleton h-14 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : orders.length === 0 ? (
            <div className="p-12 sm:p-16 text-center">
              <ShoppingCart size={40} className="text-[#C69B45]/40 mx-auto mb-3" />
              <p className="text-[#24171A] font-medium text-sm">No orders match your filters</p>
              <p className="text-xs text-[#777078] mt-1 font-light">
                Try clearing search or filter criteria to see all store orders.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="lg:hidden divide-y divide-[#EAE3DB]">
                {orders.map((o) => (
                  <div key={o._id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-mono font-semibold text-sm text-[#24171A]">#{o.orderNumber}</p>
                        <p className="font-medium text-[#24171A] text-xs truncate">
                          {o.shippingAddress?.fullName || o.user?.name || 'Guest Customer'}
                        </p>
                        <p className="text-[11px] text-[#777078] truncate">
                          {o.user?.email || o.guestEmail || o.shippingAddress?.phone || '—'}
                        </p>
                      </div>
                      <div className="text-right shrink-0 space-y-1">
                        {getOrderStatusBadge(o.status)}
                        <p className="text-[10px] text-[#777078]">{formatDate(o.createdAt)}</p>
                      </div>
                    </div>

                    <p className="text-xs text-[#777078] truncate">
                      {formatProductsSummary(o.items)}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-[#24171A] text-sm">
                          {formatPrice(o.totalPrice || o.finalAmount || o.totalAmount || 0)}
                        </span>
                        {getPaymentStatusBadge(o.paymentStatus)}
                        <span className="text-[10px] uppercase tracking-wider text-[#777078]">
                          {o.paymentMethod || 'Online'}
                        </span>
                      </div>
                      <Link to={`/admin/orders/${o._id}`}>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs border-[#C69B45]/50 text-[#9A742B] hover:bg-[#190D10] hover:text-[#E8D7B5]"
                        >
                          <Eye size={12} className="mr-1" /> View
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table View */}
              <div className="hidden lg:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-[#FAF8F5]/80 hover:bg-[#FAF8F5]/80">
                      <TableHead>Order ID</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Products</TableHead>
                      <TableHead>Order Date</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Payment</TableHead>
                      <TableHead>Order Status</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {orders.map((o) => (
                      <TableRow key={o._id} className="hover:bg-[#FAF8F5]/60">
                        <TableCell className="font-semibold text-[#24171A] font-mono text-xs whitespace-nowrap">
                          #{o.orderNumber}
                        </TableCell>
                        <TableCell>
                          <p className="font-medium text-[#24171A] text-xs">
                            {o.shippingAddress?.fullName || o.user?.name || 'Guest Customer'}
                          </p>
                          <p className="text-[10px] text-[#777078] font-light">
                            {o.user?.email || o.guestEmail || o.shippingAddress?.phone || '—'}
                          </p>
                        </TableCell>
                        <TableCell className="text-xs text-[#24171A] max-w-[200px] truncate">
                          {formatProductsSummary(o.items)}
                        </TableCell>
                        <TableCell className="text-xs text-[#777078] whitespace-nowrap">
                          {formatDate(o.createdAt)}
                        </TableCell>
                        <TableCell className="font-bold text-[#24171A] text-xs whitespace-nowrap">
                          {formatPrice(o.totalPrice || o.finalAmount || o.totalAmount || 0)}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1 items-start">
                            {getPaymentStatusBadge(o.paymentStatus)}
                            <span className="text-[10px] uppercase tracking-wider text-[#777078]">
                              {o.paymentMethod || 'Online'}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {getOrderStatusBadge(o.status)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Link to={`/admin/orders/${o._id}`}>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 text-xs border-[#C69B45]/50 text-[#9A742B] hover:bg-[#190D10] hover:text-[#E8D7B5]"
                            >
                              <Eye size={12} className="mr-1" /> View
                            </Button>
                          </Link>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-[#EAE3DB] px-4 sm:px-6 py-3.5 bg-[#FAF8F5]/60">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="text-xs border-[#EAE3DB]"
                  >
                    Previous
                  </Button>
                  <span className="text-xs text-[#777078] font-medium">
                    Page {page} of {pagination.totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="text-xs border-[#EAE3DB]"
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </Card>
      </div>
    </>
  );
}
