import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { Search, UserMinus, UserCheck, Users, Trash2, AlertTriangle } from 'lucide-react';
import { userService } from '../../services/otherServices';
import { formatDate, formatPrice, getErrorMessage } from '../../lib/utils';
import { toast } from 'sonner';
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const limit = 10;

  const { data, isLoading } = useQuery({
    queryKey: ['admin-customers', search, page],
    queryFn: () => userService.getAllUsers({ search, page, limit }).then((r) => r.data),
    keepPreviousData: true,
  });

  const invalidateCustomers = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-customers'] });
    queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
  };

  const toggleStatusMutation = useMutation({
    mutationFn: (id) => userService.toggleUserStatus(id),
    onSuccess: (res) => {
      invalidateCustomers();
      toast.success(res?.data?.message || 'Client account status updated.');
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to change user status.'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => userService.deleteUser(id),
    onSuccess: (res) => {
      invalidateCustomers();
      setDeleteTarget(null);
      toast.success(res?.data?.message || 'Customer removed.');
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to delete customer.'),
  });

  const customers = data?.users || [];
  const pagination = data?.pagination || {};
  const totalCount = pagination.total ?? customers.length;

  return (
    <>
      <Helmet><title>VIP Patron Directory — Admin Suite | Tarini</title></Helmet>

      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Title */}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-serif text-2xl sm:text-3xl text-gray-900 font-light tracking-wide">
              Patrons & VIP Client Directory
            </h1>
            <Badge variant="gold" className="text-[10px]">
              {totalCount} Patrons
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-[#756A63] mt-1 font-light">
            Manage client profiles, membership status, and account permissions.
          </p>
        </div>

        {/* Toolbar Card */}
        <Card className="border border-[#DED3C4]/60 bg-white rounded-2xl p-4 shadow-xs">
          <div className="relative w-full sm:max-w-md">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#756A63]" />
            <Input
              type="text"
              placeholder="Search patrons by name or email..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pl-9 h-10 bg-gray-50/50 border-[#DED3C4] text-xs rounded-xl focus-visible:ring-[#C5A059]"
            />
          </div>
        </Card>

        {/* Customers Table Card */}
        <Card className="border border-[#DED3C4]/60 bg-white rounded-2xl overflow-hidden shadow-xs">
          {isLoading ? (
            <div className="p-8 space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="skeleton h-14 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : customers.length === 0 ? (
            <div className="p-12 sm:p-16 text-center">
              <Users size={40} className="text-[#C5A059]/40 mx-auto mb-3" />
              <p className="text-gray-900 font-medium text-sm">No registered patrons found</p>
              <p className="text-xs text-[#756A63] mt-1 font-light">Try adjusting your search terms.</p>
            </div>
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="md:hidden divide-y divide-[#DED3C4]/50">
                {customers.map((c) => (
                  <div key={c._id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar className="w-10 h-10 rounded-full border border-[#DED3C4] shrink-0">
                          <AvatarFallback className="bg-gradient-to-br from-[#1F1517] to-[#3E2024] text-[#C5A059] font-bold text-xs">
                            {c.name?.[0] || 'C'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-900 text-sm truncate">{c.name}</p>
                          <p className="text-[11px] text-[#756A63] truncate">{c.email}</p>
                        </div>
                      </div>
                      {c.isActive ? (
                        <Badge variant="success" className="text-[10px] shrink-0">Active</Badge>
                      ) : (
                        <Badge variant="destructive" className="text-[10px] shrink-0">Suspended</Badge>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs text-[#756A63]">
                      <span className="font-mono">{c.phone || 'No phone'}</span>
                      <span>Joined {formatDate(c.createdAt)}</span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-xs font-semibold text-gray-900">
                        {formatPrice(c.totalSpent ?? 0)} · {c.ordersCount ?? 0} orders
                      </span>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={toggleStatusMutation.isPending}
                          onClick={() => toggleStatusMutation.mutate(c._id)}
                          className={c.isActive ? "text-gray-600 hover:text-red-600 h-8 text-xs" : "text-emerald-600 h-8 text-xs"}
                        >
                          {c.isActive ? <UserMinus size={13} className="mr-1" /> : <UserCheck size={13} className="mr-1" />}
                          {c.isActive ? 'Suspend' : 'Activate'}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => setDeleteTarget(c)}
                          className="text-gray-400 hover:text-red-600"
                          title="Delete patron"
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table View */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Patron</TableHead>
                      <TableHead>Membership Tier</TableHead>
                      <TableHead>Contact Telephony</TableHead>
                      <TableHead>Patronage Valuation</TableHead>
                      <TableHead>Membership Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {customers.map((c) => (
                      <TableRow key={c._id} className="hover:bg-amber-50/20">
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="w-10 h-10 rounded-full border border-[#DED3C4]">
                              <AvatarFallback className="bg-gradient-to-br from-[#1F1517] to-[#3E2024] text-[#C5A059] font-bold text-xs">
                                {c.name?.[0] || 'C'}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p className="font-semibold text-gray-900 text-xs truncate">{c.name}</p>
                              <p className="text-[10px] text-[#756A63] truncate font-light">{c.email}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="gold" className="text-[10px]">
                            {c.tier || 'Gold Elite'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-gray-700 font-mono">
                          {c.phone || '—'}
                        </TableCell>
                        <TableCell className="text-xs font-bold text-gray-900">
                          {formatPrice(c.totalSpent ?? 0)}
                          <span className="text-[10px] text-gray-400 font-light block">{c.ordersCount ?? 0} acquisitions</span>
                        </TableCell>
                        <TableCell className="text-xs text-[#756A63]">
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
                              variant="ghost"
                              size="sm"
                              disabled={toggleStatusMutation.isPending}
                              onClick={() => toggleStatusMutation.mutate(c._id)}
                              className={c.isActive ? "text-gray-500 hover:text-red-600 hover:bg-red-50 text-xs" : "text-emerald-600 hover:bg-emerald-50 text-xs"}
                              title={c.isActive ? 'Suspend membership' : 'Reactivate account'}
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
                <div className="flex items-center justify-between border-t border-[#DED3C4]/60 px-4 sm:px-6 py-3.5 bg-gray-50/50">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="text-xs"
                  >
                    Previous
                  </Button>
                  <span className="text-xs text-[#756A63] font-medium">
                    Page {page} of {pagination.totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="text-xs"
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </Card>
      </div>

      {/* Delete Customer Confirmation */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open && !deleteMutation.isPending) setDeleteTarget(null); }}>
        <DialogContent className="w-[92vw] sm:max-w-md rounded-2xl">
          <DialogHeader>
            <div className="flex items-center gap-2 text-red-400">
              <AlertTriangle size={18} />
              <DialogTitle>Remove Customer Account</DialogTitle>
            </div>
            <DialogDescription className="pt-2 text-xs text-[#D8CCC2]">
              Are you sure you want to permanently remove <span className="font-semibold text-[#F3E7C4]">{deleteTarget?.name}</span> ({deleteTarget?.email})?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={deleteMutation.isPending}
              onClick={() => setDeleteTarget(null)}
              className="border-white/20 text-white hover:bg-white/10 text-xs"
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
