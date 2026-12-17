import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import {
  Search,
  UserMinus,
  UserCheck,
  Users,
  Trash2,
  AlertTriangle,
  Eye,
  Mail,
  Phone,
  MapPin,
  ShoppingBag,
  ExternalLink,
} from 'lucide-react';
import { userService } from '../../services/otherServices';
import { formatDate, formatPrice, getErrorMessage } from '../../lib/utils';
import { toast } from 'sonner';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function AdminCustomers() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [detailCustomerId, setDetailCustomerId] = useState(null);
  const limit = 10;

  const isActiveParam = statusFilter === 'all' ? '' : statusFilter;

  const { data, isLoading } = useQuery({
    queryKey: ['admin-customers', search, statusFilter, page],
    queryFn: () =>
      userService
        .getAllUsers({ search, isActive: isActiveParam, page, limit })
        .then((r) => r.data),
    keepPreviousData: true,
  });

  const { data: detailData, isLoading: detailLoading } = useQuery({
    queryKey: ['admin-customer-detail', detailCustomerId],
    queryFn: () => userService.getUserDetails(detailCustomerId).then((r) => r.data),
    enabled: !!detailCustomerId,
  });

  const invalidateCustomers = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-customers'] });
    queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
  };

  const toggleStatusMutation = useMutation({
    mutationFn: (id) => userService.toggleUserStatus(id),
    onSuccess: (res) => {
      invalidateCustomers();
      if (detailCustomerId) {
        queryClient.invalidateQueries({ queryKey: ['admin-customer-detail', detailCustomerId] });
      }
      toast.success(res?.data?.message || 'Customer account status updated.');
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to change customer status.'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => userService.deleteUser(id),
    onSuccess: (res) => {
      invalidateCustomers();
      setDeleteTarget(null);
      if (detailCustomerId === deleteTarget?._id) setDetailCustomerId(null);
      toast.success(res?.data?.message || 'Customer removed.');
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to delete customer.'),
  });

  const customers = data?.users || [];
  const pagination = data?.pagination || {};
  const totalCount = pagination.total ?? customers.length;
  const selectedCustomer = detailData?.customer;
  const customerOrders = detailData?.orders || [];
  const customerAddresses = detailData?.addresses || [];

  return (
    <>
      <Helmet><title>Customers — Tarini Admin</title></Helmet>

      <div className="space-y-6 max-w-7xl mx-auto">
        <AdminPageHeader
          title="Customers"
          subtitle="View registered customers, order history, total spending, and account status."
          badge={`${totalCount} Customers`}
          breadcrumbs={[
            { label: 'Dashboard', href: '/admin' },
            { label: 'Customers' },
          ]}
        />

        {/* Toolbar Card */}
        <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-4 shadow-xs">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative w-full sm:max-w-md">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#777078]" />
              <Input
                type="text"
                placeholder="Search by name, email, or phone..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="pl-9 h-10 bg-[#FAF8F5] border-[#EAE3DB] text-xs text-[#24171A] rounded-xl focus-visible:ring-[#C69B45]"
              />
            </div>

            <div className="w-full sm:w-48">
              <Select
                value={statusFilter}
                onValueChange={(val) => {
                  setStatusFilter(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-10 bg-[#FAF8F5] border-[#EAE3DB] text-xs rounded-xl">
                  <SelectValue placeholder="All Customers" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Customers</SelectItem>
                  <SelectItem value="true">Active Only</SelectItem>
                  <SelectItem value="false">Suspended Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </Card>

        {/* Customers Table Card */}
        <Card className="border border-[#EAE3DB] bg-white rounded-2xl overflow-hidden shadow-xs">
          {isLoading ? (
            <div className="p-8 space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="skeleton h-14 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : customers.length === 0 ? (
            <div className="p-12 sm:p-16 text-center">
              <Users size={40} className="text-[#C69B45]/40 mx-auto mb-3" />
              <p className="text-[#24171A] font-medium text-sm">No customers found</p>
              <p className="text-xs text-[#777078] mt-1 font-light">
                Try adjusting your search or filter criteria.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="lg:hidden divide-y divide-[#EAE3DB]">
                {customers.map((c) => (
                  <div key={c._id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar className="w-10 h-10 rounded-full border border-[#EAE3DB] shrink-0">
                          <AvatarFallback className="bg-[#190D10] text-[#E8D7B5] font-bold text-xs">
                            {c.name?.[0]?.toUpperCase() || 'C'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#24171A] text-sm truncate">{c.name}</p>
                          <p className="text-[11px] text-[#777078] truncate">{c.email}</p>
                        </div>
                      </div>
                      {c.isActive ? (
                        <Badge variant="success" className="text-[10px] shrink-0">Active</Badge>
                      ) : (
                        <Badge variant="destructive" className="text-[10px] shrink-0">Suspended</Badge>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs text-[#777078]">
                      <span className="font-mono">{c.phone || 'No phone'}</span>
                      <span>Joined {formatDate(c.createdAt)}</span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="text-xs font-semibold text-[#24171A]">
                        {formatPrice(c.totalSpent ?? 0)} · {c.ordersCount ?? 0} orders
                      </span>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setDetailCustomerId(c._id)}
                          className="h-8 text-xs border-[#C69B45]/50 text-[#9A742B] hover:bg-[#190D10] hover:text-[#E8D7B5]"
                        >
                          <Eye size={13} className="mr-1" /> Details
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={toggleStatusMutation.isPending}
                          onClick={() => toggleStatusMutation.mutate(c._id)}
                          className={
                            c.isActive
                              ? 'text-[#777078] hover:text-red-600 h-8 text-xs border-[#EAE3DB]'
                              : 'text-emerald-700 h-8 text-xs border-[#EAE3DB]'
                          }
                        >
                          {c.isActive ? <UserMinus size={13} /> : <UserCheck size={13} />}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => setDeleteTarget(c)}
                          className="text-gray-400 hover:text-red-600"
                          title="Delete customer"
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table View */}
              <div className="hidden lg:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-[#FAF8F5]/80 hover:bg-[#FAF8F5]/80">
                      <TableHead>Customer</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Orders</TableHead>
                      <TableHead>Total Spending</TableHead>
                      <TableHead>Registration Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {customers.map((c) => (
                      <TableRow key={c._id} className="hover:bg-[#FAF8F5]/60">
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="w-9 h-9 rounded-full border border-[#EAE3DB]">
                              <AvatarFallback className="bg-[#190D10] text-[#E8D7B5] font-bold text-xs">
                                {c.name?.[0]?.toUpperCase() || 'C'}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p className="font-semibold text-[#24171A] text-xs truncate">{c.name}</p>
                              <p className="text-[11px] text-[#777078] truncate">{c.email}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-[#24171A] font-mono">
                          {c.phone || '—'}
                        </TableCell>
                        <TableCell className="text-xs font-medium text-[#24171A]">
                          {c.ordersCount ?? 0}
                        </TableCell>
                        <TableCell className="text-xs font-bold text-[#24171A]">
                          {formatPrice(c.totalSpent ?? 0)}
                        </TableCell>
                        <TableCell className="text-xs text-[#777078]">
                          {formatDate(c.createdAt)}
                        </TableCell>
                        <TableCell>
                          {c.isActive ? (
                            <Badge variant="success" className="text-[10px]">Active</Badge>
                          ) : (
                            <Badge variant="destructive" className="text-[10px]">Suspended</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setDetailCustomerId(c._id)}
                              className="h-8 text-xs border-[#C69B45]/50 text-[#9A742B] hover:bg-[#190D10] hover:text-[#E8D7B5]"
                            >
                              <Eye size={13} className="mr-1" /> Details
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={toggleStatusMutation.isPending}
                              onClick={() => toggleStatusMutation.mutate(c._id)}
                              className={
                                c.isActive
                                  ? 'text-[#777078] hover:text-red-600 hover:bg-red-50 text-xs'
                                  : 'text-emerald-700 hover:bg-emerald-50 text-xs'
                              }
                              title={c.isActive ? 'Suspend account' : 'Activate account'}
                            >
                              {c.isActive ? <UserMinus size={14} className="mr-1" /> : <UserCheck size={14} className="mr-1" />}
                              {c.isActive ? 'Suspend' : 'Activate'}
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => setDeleteTarget(c)}
                              className="text-gray-400 hover:text-red-600 hover:bg-red-50"
                              title="Delete customer"
                            >
                              <Trash2 size={14} />
                            </Button>
                          </div>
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
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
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

      {/* Customer Details & Order History Modal */}
      <Dialog open={!!detailCustomerId} onOpenChange={(open) => { if (!open) setDetailCustomerId(null); }}>
        <DialogContent className="w-[94vw] sm:max-w-2xl max-h-[85vh] overflow-y-auto bg-[#FAF8F5] text-[#24171A] border-[#EAE3DB] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl text-[#24171A] font-normal">
              Customer Profile & Order History
            </DialogTitle>
            <DialogDescription className="text-xs text-[#777078]">
              Contact details, saved addresses, and past orders
            </DialogDescription>
          </DialogHeader>

          {detailLoading ? (
            <div className="space-y-3 py-4">
              <div className="skeleton h-20 rounded-xl" />
              <div className="skeleton h-32 rounded-xl" />
            </div>
          ) : selectedCustomer ? (
            <div className="space-y-5 py-2">
              {/* Profile Summary */}
              <div className="bg-white border border-[#EAE3DB] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-serif text-lg text-[#24171A]">{selectedCustomer.name}</h3>
                    {selectedCustomer.isActive ? (
                      <Badge variant="success" className="text-[10px]">Active</Badge>
                    ) : (
                      <Badge variant="destructive" className="text-[10px]">Suspended</Badge>
                    )}
                  </div>
                  <p className="text-xs text-[#777078] flex items-center gap-1.5">
                    <Mail size={12} className="text-[#C69B45]" /> {selectedCustomer.email}
                  </p>
                  <p className="text-xs text-[#777078] flex items-center gap-1.5">
                    <Phone size={12} className="text-[#C69B45]" /> {selectedCustomer.phone || 'Not provided'}
                  </p>
                  <p className="text-[11px] text-[#777078]">
                    Registered on {formatDate(selectedCustomer.createdAt)}
                  </p>
                </div>

                <div className="flex gap-3 sm:text-right">
                  <div className="bg-[#FAF8F5] border border-[#EAE3DB] rounded-lg px-3 py-2">
                    <p className="text-[10px] uppercase tracking-wider text-[#777078]">Orders</p>
                    <p className="font-bold text-base text-[#24171A]">{selectedCustomer.ordersCount ?? 0}</p>
                  </div>
                  <div className="bg-[#FAF8F5] border border-[#EAE3DB] rounded-lg px-3 py-2">
                    <p className="text-[10px] uppercase tracking-wider text-[#777078]">Total Spent</p>
                    <p className="font-bold text-base text-[#9A742B]">
                      {formatPrice(selectedCustomer.totalSpent ?? 0)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Saved Addresses */}
              {customerAddresses.length > 0 && (
                <div className="bg-white border border-[#EAE3DB] rounded-xl p-4 space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#777078] flex items-center gap-1.5">
                    <MapPin size={13} className="text-[#C69B45]" /> Saved Addresses
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {customerAddresses.map((addr) => (
                      <div key={addr._id} className="text-xs p-2.5 rounded-lg bg-[#FAF8F5] border border-[#EAE3DB]/80">
                        <p className="font-semibold text-[#24171A]">
                          {addr.fullName || selectedCustomer.name}{' '}
                          {addr.isDefault && <span className="text-[10px] text-[#9A742B]">(Default)</span>}
                        </p>
                        <p className="text-[#777078] mt-0.5">{addr.street || addr.addressLine1}</p>
                        <p className="text-[#777078]">
                          {[addr.city, addr.state, addr.postalCode || addr.pincode].filter(Boolean).join(', ')}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Separator className="bg-[#EAE3DB]" />

              {/* Order History */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#777078] flex items-center gap-1.5">
                  <ShoppingBag size={13} className="text-[#C69B45]" /> Order History ({customerOrders.length})
                </h4>
                {customerOrders.length === 0 ? (
                  <p className="text-xs text-[#777078] bg-white border border-[#EAE3DB] rounded-xl p-4 text-center">
                    This customer has not placed any orders yet.
                  </p>
                ) : (
                  <div className="bg-white border border-[#EAE3DB] rounded-xl divide-y divide-[#EAE3DB]/70">
                    {customerOrders.map((ord) => (
                      <div key={ord._id} className="p-3 flex items-center justify-between gap-3 text-xs">
                        <div>
                          <p className="font-mono font-semibold text-[#24171A]">#{ord.orderNumber}</p>
                          <p className="text-[11px] text-[#777078]">
                            {formatDate(ord.createdAt)} · {ord.items?.length || 0} item(s)
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <p className="font-bold text-[#24171A]">{formatPrice(ord.totalPrice || 0)}</p>
                            <span className="text-[10px] uppercase text-[#777078]">{ord.status}</span>
                          </div>
                          <Link to={`/admin/orders/${ord._id}`} onClick={() => setDetailCustomerId(null)}>
                            <Button
                              variant="outline"
                              size="icon-sm"
                              className="border-[#EAE3DB] text-[#9A742B] hover:bg-[#190D10] hover:text-[#E8D7B5]"
                              title="Open order"
                            >
                              <ExternalLink size={12} />
                            </Button>
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDetailCustomerId(null)}
              className="border-[#EAE3DB] bg-white text-[#24171A] hover:bg-[#FAF8F5] text-xs"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Customer Confirmation */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open && !deleteMutation.isPending) setDeleteTarget(null); }}>
        <DialogContent className="w-[92vw] sm:max-w-md rounded-2xl bg-[#190D10] text-white border-[#C69B45]/20">
          <DialogHeader>
            <div className="flex items-center gap-2 text-red-400">
              <AlertTriangle size={18} />
              <DialogTitle>Remove Customer Account</DialogTitle>
            </div>
            <DialogDescription className="pt-2 text-xs text-[#E8D7B5]/80">
              Are you sure you want to permanently remove{' '}
              <span className="font-semibold text-white">{deleteTarget?.name}</span> ({deleteTarget?.email})?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              disabled={deleteMutation.isPending}
              onClick={() => setDeleteTarget(null)}
              className="bg-white/10 border border-white/20 text-white hover:bg-white/20 text-xs"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={deleteMutation.isPending}
              onClick={() => deleteMutation.mutate(deleteTarget._id)}
              className="bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
            >
              {deleteMutation.isPending ? 'Removing...' : 'Remove Customer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
