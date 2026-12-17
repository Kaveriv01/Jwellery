import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import {
  MapPin,
  CreditCard,
  Phone,
  Package,
  Truck,
  Printer,
  XCircle,
  AlertTriangle,
  Mail,
} from 'lucide-react';
import { orderService } from '../../services/orderService';
import { formatPrice, formatDate, getErrorMessage } from '../../lib/utils';
import { ORDER_STATUSES } from '../../constants';
import { toast } from 'sonner';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

export default function AdminOrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [trackingInput, setTrackingInput] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-order', id],
    queryFn: () => orderService.getAdminOrderById(id).then((r) => r.data),
  });

  const order = data?.order;

  useEffect(() => {
    if (order?.trackingNumber) {
      setTrackingInput(order.trackingNumber);
    }
  }, [order?.trackingNumber]);

  const updateStatusMutation = useMutation({
    mutationFn: ({ status, note, trackingNumber }) =>
      orderService.updateStatus(id, { status, note, trackingNumber }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-order', id] });
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      queryClient.invalidateQueries({ queryKey: ['recent-orders-admin'] });
      queryClient.invalidateQueries({ queryKey: ['order-status-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      setCancelOpen(false);
      toast.success(res?.data?.message || 'Order updated successfully.');
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to update order.'),
  });

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto py-8 space-y-4">
        <div className="skeleton h-12 w-56 rounded-xl" />
        <div className="skeleton h-96 rounded-2xl" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-md mx-auto py-24 text-center">
        <Package size={48} className="text-[#C69B45]/40 mx-auto mb-3" />
        <p className="text-[#24171A] font-medium">Order not found</p>
        <Button
          onClick={() => navigate('/admin/orders')}
          variant="outline"
          className="mt-4 text-xs border-[#EAE3DB]"
        >
          Return to Orders
        </Button>
      </div>
    );
  }

  const handleStatusChange = (nextStatus) => {
    updateStatusMutation.mutate({
      status: nextStatus,
      note: `Status updated to ${nextStatus} by Admin`,
      trackingNumber: trackingInput.trim() || undefined,
    });
  };

  const handleSaveTracking = (e) => {
    e.preventDefault();
    if (!trackingInput.trim()) return;
    updateStatusMutation.mutate({
      status: order.status,
      note: `Tracking updated to ${trackingInput.trim()}`,
      trackingNumber: trackingInput.trim(),
    });
  };

  const handleConfirmCancel = () => {
    updateStatusMutation.mutate({
      status: 'cancelled',
      note: 'Order cancelled by Admin',
      trackingNumber: trackingInput.trim() || undefined,
    });
  };

  const canCancel = !['delivered', 'cancelled', 'returned', 'refunded'].includes(
    order.status?.toLowerCase()
  );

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
        return <Badge variant="outline" className="uppercase">{orderStatus || 'Placed'}</Badge>;
    }
  };

  const itemsSubtotal =
    order.itemsSubtotal ||
    order.totalAmount ||
    order.items?.reduce(
      (sum, item) => sum + (item.discountPrice || item.price || item.product?.price || 0) * (item.quantity || 1),
      0
    ) ||
    0;

  return (
    <>
      <Helmet><title>Order #{order.orderNumber} — Tarini Admin</title></Helmet>

      <div className="space-y-6 max-w-6xl mx-auto">
        <AdminPageHeader
          title={`Order #${order.orderNumber}`}
          subtitle={`Placed on ${formatDate(order.createdAt)} • Tracking: ${order.trackingNumber || 'Not assigned'}`}
          badge={order.status?.toUpperCase()}
          breadcrumbs={[
            { label: 'Dashboard', href: '/admin' },
            { label: 'Orders', href: '/admin/orders' },
            { label: `#${order.orderNumber}` },
          ]}
          actions={
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => window.print()}
                className="h-9 text-xs border-[#EAE3DB] bg-white text-[#24171A] hover:bg-[#FAF8F5] gap-1.5"
              >
                <Printer size={14} /> Print Invoice
              </Button>

              {canCancel && (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={updateStatusMutation.isPending}
                  onClick={() => setCancelOpen(true)}
                  className="h-9 text-xs gap-1.5"
                >
                  <XCircle size={14} /> Cancel Order
                </Button>
              )}

              <div className="w-40">
                <Select
                  value={order.status}
                  onValueChange={handleStatusChange}
                  disabled={updateStatusMutation.isPending}
                >
                  <SelectTrigger className="h-9 bg-white border-[#EAE3DB] font-semibold text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ORDER_STATUSES.map((s) => (
                      <SelectItem key={s} value={s} className="capitalize">
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          }
        />

        {/* Print Invoice Brand Header (visible only when printing) */}
        <div className="hidden print:flex items-center justify-between border-b border-[#EAE3DB] pb-4 mb-4">
          <div>
            <h2 className="font-serif text-2xl tracking-widest text-[#24171A]">TARINI JEWELLERS</h2>
            <p className="text-xs text-[#777078]">Tax Invoice & Order Summary</p>
          </div>
          <div className="text-right text-xs text-[#777078]">
            <p className="font-mono font-bold text-[#24171A]">Order #{order.orderNumber}</p>
            <p>Date: {formatDate(order.createdAt)}</p>
          </div>
        </div>

        {/* Grid: Items & Shipping on Left, Pricing & Customer Details on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-6 shadow-xs">
              <CardHeader className="p-0 mb-4 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="font-serif text-lg text-[#24171A] font-normal">
                    Order Items ({order.items?.length || 0})
                  </CardTitle>
                  <CardDescription className="text-xs text-[#777078]">
                    Jewellery pieces included in this order
                  </CardDescription>
                </div>
                {getOrderStatusBadge(order.status)}
              </CardHeader>
              <CardContent className="p-0 divide-y divide-[#EAE3DB]/70">
                {order.items?.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-4 py-4 first:pt-0 last:pb-0">
                    <Avatar className="w-16 h-16 rounded-xl border border-[#EAE3DB]">
                      <AvatarImage
                        src={item.image || item.product?.images?.[0]?.url}
                        alt={item.name || item.product?.name}
                      />
                      <AvatarFallback className="bg-[#FAF8F5] text-[#9A742B] font-bold">
                        TJ
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-[#24171A] text-sm truncate">
                        {item.name || item.product?.name || 'Jewellery Item'}
                      </p>
                      <p className="text-xs text-[#777078] font-mono mt-0.5">
                        SKU: {item.sku || item.product?.sku || 'N/A'}
                      </p>
                      <p className="text-xs text-[#777078] mt-1">
                        Quantity: <span className="font-semibold text-[#24171A]">{item.quantity || 1}</span>
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-bold text-sm text-[#24171A]">
                        {formatPrice(
                          (item.discountPrice || item.price || item.product?.price || 0) * (item.quantity || 1)
                        )}
                      </p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Shipping & Tracking Card */}
            <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-6 shadow-xs">
              <CardHeader className="p-0 mb-4 flex flex-row items-center gap-2">
                <Truck size={16} className="text-[#C69B45]" />
                <div>
                  <CardTitle className="font-serif text-lg text-[#24171A] font-normal">
                    Shipping & Tracking
                  </CardTitle>
                  <CardDescription className="text-xs text-[#777078]">
                    Courier partner and consignment tracking details
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="p-0 space-y-2 text-xs">
                <div className="flex justify-between py-2 border-b border-[#EAE3DB]/60">
                  <span className="text-[#777078]">Courier Partner</span>
                  <span className="font-semibold text-[#24171A]">
                    {order.courierPartner || 'BlueDart / Sequel Logistics'}
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2 border-b border-[#EAE3DB]/60">
                  <span className="text-[#777078]">Tracking Number</span>
                  <form onSubmit={handleSaveTracking} className="flex items-center gap-2 print:hidden">
                    <Input
                      value={trackingInput}
                      onChange={(e) => setTrackingInput(e.target.value)}
                      placeholder="TRN-882190"
                      className="h-8 w-40 font-mono text-xs rounded-lg border-[#EAE3DB] bg-[#FAF8F5]"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      disabled={updateStatusMutation.isPending}
                      className="h-8 px-3 bg-[#190D10] text-[#E8D7B5] text-xs rounded-lg cursor-pointer"
                    >
                      Save
                    </Button>
                  </form>
                  <span className="hidden print:inline font-mono font-semibold text-[#24171A]">
                    {order.trackingNumber || 'Not assigned'}
                  </span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-[#777078]">Transit Insurance</span>
                  <Badge variant="success" className="text-[10px]">Insured Shipping</Badge>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column */}
          <div className="space-y-5">
            {/* Order Summary */}
            <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-6 shadow-xs">
              <CardHeader className="p-0 mb-4">
                <CardTitle className="font-serif text-base text-[#24171A] font-normal">
                  Order Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0 space-y-2.5 text-xs">
                <div className="flex justify-between text-[#777078]">
                  <span>Subtotal</span>
                  <span className="font-medium text-[#24171A]">{formatPrice(itemsSubtotal)}</span>
                </div>
                {order.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Coupon Discount</span>
                    <span>-{formatPrice(order.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#777078]">
                  <span>Shipping</span>
                  <span className="text-emerald-700 font-medium">
                    {order.shippingCharge > 0 ? formatPrice(order.shippingCharge) : 'Complimentary'}
                  </span>
                </div>
                <Separator className="my-2 bg-[#EAE3DB]" />
                <div className="flex justify-between text-sm font-bold text-[#24171A] pt-1">
                  <span>Total Amount</span>
                  <span className="text-[#9A742B]">
                    {formatPrice(order.totalPrice || order.finalAmount || order.totalAmount || itemsSubtotal)}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Customer & Delivery Address */}
            <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-6 shadow-xs">
              <CardHeader className="p-0 mb-3 flex flex-row items-center gap-2">
                <MapPin size={15} className="text-[#C69B45]" />
                <CardTitle className="font-serif text-base text-[#24171A] font-normal">
                  Customer & Shipping
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0 text-xs space-y-1.5">
                <p className="font-semibold text-[#24171A] text-sm">
                  {order.shippingAddress?.fullName || order.user?.name || 'Guest Customer'}
                </p>
                {(order.user?.email || order.guestEmail) && (
                  <p className="text-[#777078] flex items-center gap-1.5">
                    <Mail size={11} className="text-[#C69B45]" /> {order.user?.email || order.guestEmail}
                  </p>
                )}
                {(order.shippingAddress?.street || order.shippingAddress?.addressLine1) && (
                  <p className="text-[#777078] leading-relaxed pt-1">
                    {order.shippingAddress?.street || order.shippingAddress?.addressLine1}
                  </p>
                )}
                {(order.shippingAddress?.city || order.shippingAddress?.state || order.shippingAddress?.postalCode || order.shippingAddress?.pincode) && (
                  <p className="text-[#777078]">
                    {[order.shippingAddress?.city, order.shippingAddress?.state].filter(Boolean).join(', ')}
                    {order.shippingAddress?.postalCode || order.shippingAddress?.pincode
                      ? ` - ${order.shippingAddress?.postalCode || order.shippingAddress?.pincode}`
                      : ''}
                  </p>
                )}
                {(order.shippingAddress?.phone || order.user?.phone) && (
                  <p className="text-[#777078] font-medium pt-1 flex items-center gap-1.5">
                    <Phone size={11} className="text-[#C69B45]" /> {order.shippingAddress?.phone || order.user?.phone}
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Payment Details */}
            <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-6 shadow-xs">
              <CardHeader className="p-0 mb-3 flex flex-row items-center gap-2">
                <CreditCard size={15} className="text-[#C69B45]" />
                <CardTitle className="font-serif text-base text-[#24171A] font-normal">
                  Payment Details
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#777078]">Method</span>
                  <span className="font-medium text-[#24171A] uppercase">
                    {order.paymentMethod || 'Online'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#777078]">Status</span>
                  {order.paymentStatus === 'paid' ? (
                    <Badge variant="success">PAID</Badge>
                  ) : order.paymentStatus === 'failed' ? (
                    <Badge variant="destructive">FAILED</Badge>
                  ) : order.paymentStatus === 'refunded' ? (
                    <Badge variant="secondary">REFUNDED</Badge>
                  ) : (
                    <Badge variant="warning">PENDING</Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Cancel Order Confirmation Modal */}
      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent className="sm:max-w-md border-[#C69B45]/20 bg-[#190D10] text-white">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl text-white font-normal flex items-center gap-2">
              <AlertTriangle size={18} className="text-red-400" />
              Cancel Order
            </DialogTitle>
            <DialogDescription className="text-[#E8D7B5]/70 text-xs">
              Are you sure you want to cancel order{' '}
              <span className="text-white font-mono font-semibold">#{order.orderNumber}</span>?
              This will mark the order status as cancelled and restore inventory if applicable.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              disabled={updateStatusMutation.isPending}
              onClick={() => setCancelOpen(false)}
              className="bg-white/10 border border-white/20 text-white hover:bg-white/20 text-xs"
            >
              Keep Order
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={updateStatusMutation.isPending}
              onClick={handleConfirmCancel}
              className="text-xs font-semibold"
            >
              {updateStatusMutation.isPending ? 'Cancelling...' : 'Confirm Cancellation'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
