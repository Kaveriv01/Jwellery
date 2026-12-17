import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { Plus, Search, Edit2, Trash2, Tag, Eye, AlertTriangle, Download } from 'lucide-react';
import { productService } from '../../services/productService';
import { categoryService } from '../../services/otherServices';
import { dummyProducts } from '../../lib/dummyData';
import { formatPrice, formatDate, getErrorMessage } from '../../lib/utils';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import { toast } from 'sonner';
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function AdminProducts() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const limit = 10;

  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoryService.getAll().then((r) => r.data),
    staleTime: 5 * 60_000,
  });

  const categories = catData?.categories || [];

  const { data, isLoading } = useQuery({
    queryKey: ['admin-products', page, search, selectedCategory, availabilityFilter, sortBy],
    queryFn: () =>
      productService
        .getAdminProducts({
          page,
          limit,
          search: search || undefined,
          category: selectedCategory || undefined,
          isActive:
            availabilityFilter === 'archived'
              ? 'false'
              : availabilityFilter === 'active'
              ? 'true'
              : undefined,
          availability:
            ['in_stock', 'low_stock', 'out_of_stock'].includes(availabilityFilter)
              ? availabilityFilter
              : undefined,
          sortBy,
        })
        .then((r) => r.data),
    keepPreviousData: true,
  });

  const invalidateProductQueries = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-products'] });
    queryClient.invalidateQueries({ queryKey: ['products'] });
    queryClient.invalidateQueries({ queryKey: ['featured-products'] });
    queryClient.invalidateQueries({ queryKey: ['diamond-rings'] });
    queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    queryClient.invalidateQueries({ queryKey: ['top-products'] });
  };

  const toggleMutation = useMutation({
    mutationFn: (id) => productService.toggleStatus(id),
    onSuccess: (res) => {
      invalidateProductQueries();
      toast.success(res?.data?.message || 'Product status updated.');
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to update product status.'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => productService.delete(id),
    onSuccess: (res) => {
      invalidateProductQueries();
      setDeleteTarget(null);
      toast.success(res?.data?.message || 'Product deleted.');
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to delete product.'),
  });

  const importStorefrontMutation = useMutation({
    mutationFn: async () => {
      const [{ data: existingData }, { data: freshCatsData }] = await Promise.all([
        productService.getAdminProducts({ page: 1, limit: 200 }),
        categoryService.getAll(),
      ]);

      const existingProducts = existingData?.products || [];
      const existingSlugs = new Set(existingProducts.map((p) => p.slug?.toLowerCase()));
      const existingNames = new Set(existingProducts.map((p) => p.name?.trim().toLowerCase()));
      const availableCats = freshCatsData?.categories || categories;
      const catBySlug = new Map(availableCats.map((c) => [c.slug?.toLowerCase(), c._id]));

      const pending = dummyProducts.filter(
        (item) =>
          !existingSlugs.has(item.slug?.toLowerCase()) &&
          !existingNames.has(item.name?.trim().toLowerCase())
      );

      if (pending.length === 0) {
        return { added: 0, total: dummyProducts.length };
      }

      let added = 0;
      for (const item of pending) {
        const catSlug = item.category?.slug?.toLowerCase();
        const categoryId = catBySlug.get(catSlug) || availableCats[0]?._id;
        if (!categoryId) continue;

        const nameLower = item.name.toLowerCase();
        const material = nameLower.includes('silver')
          ? 'Silver'
          : nameLower.includes('platinum')
          ? 'Platinum'
          : 'Gold';

        await productService.create({
          name: item.name,
          shortDescription: item.shortDescription || item.name,
          description: `${item.shortDescription || item.name} Handcrafted fine jewellery by Tarini.`,
          price: item.price,
          discountPrice: item.discountPrice || undefined,
          category: categoryId,
          stock: 15,
          sku: `TRN-${String(item._id || added + 1).replace(/[^a-zA-Z0-9]/g, '').toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
          material,
          purity: material === 'Gold' ? '18K Gold' : '925 Sterling',
          gender: 'Women',
          isFeatured: Boolean(item.isFeatured),
          isNewArrival: Boolean(item.isNewArrival),
          isBestSeller: Boolean(item.isBestSeller),
          isTrending: Boolean(item.isTrending),
          imageUrl: item.images?.[0]?.url || '',
        });
        added += 1;
      }

      return { added, total: dummyProducts.length };
    },
    onSuccess: ({ added }) => {
      invalidateProductQueries();
      if (added === 0) {
        toast.info('All storefront showcase products are already in your catalog.');
      } else {
        toast.success(`Imported ${added} storefront ${added === 1 ? 'product' : 'products'} into catalog.`);
      }
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to import storefront products.'),
  });

  const products = data?.products || [];
  const pagination = data?.pagination || {};
  const totalCount = pagination.total ?? products.length;

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteMutation.mutate(deleteTarget._id);
  };

  return (
    <>
      <Helmet><title>Products — Tarini Admin</title></Helmet>

      <div className="space-y-6 max-w-7xl mx-auto">
        <AdminPageHeader
          title="Products"
          subtitle="Manage product listings, pricing, stock availability, and storefront visibility."
          badge={`${totalCount} Items`}
          breadcrumbs={[{ label: 'Products' }]}
          actions={
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => importStorefrontMutation.mutate()}
                disabled={importStorefrontMutation.isPending}
                className="border-[#EAE3DB] bg-white hover:bg-[#FAF8F5] text-[#24171A] rounded-xl h-9 px-3.5 text-xs font-medium flex items-center gap-2 cursor-pointer"
              >
                <Download size={14} className="text-[#C69B45]" />
                {importStorefrontMutation.isPending ? 'Importing...' : 'Import Storefront Catalog'}
              </Button>
              <Button
                asChild
                className="bg-[#190D10] hover:bg-[#2E181E] text-[#E8D7B5] rounded-xl h-9 px-4 text-xs font-medium flex items-center gap-2"
              >
                <Link to="/admin/products/new">
                  <Plus size={15} /> Add Product
                </Link>
              </Button>
            </>
          }
        />

        {/* Toolbar Card */}
        <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-4 shadow-xs">
          <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
            <div className="relative w-full lg:max-w-sm">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#777078]" />
              <Input
                type="text"
                placeholder="Search by name, SKU, or gemstone..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="pl-9 h-10 bg-[#FAF8F5]/60 border-[#EAE3DB] text-xs rounded-xl focus-visible:ring-[#C69B45]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 w-full lg:w-auto">
              <div className="w-full sm:w-44">
                <Select
                  value={selectedCategory || '__all__'}
                  onValueChange={(val) => {
                    setSelectedCategory(val === '__all__' ? '' : val);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="bg-[#FAF8F5]/60">
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">All Categories</SelectItem>
                    {categories.map((cat) => (
                      <SelectItem key={cat._id} value={cat._id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="w-full sm:w-44">
                <Select
                  value={availabilityFilter || '__all__'}
                  onValueChange={(val) => {
                    setAvailabilityFilter(val === '__all__' ? '' : val);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="bg-[#FAF8F5]/60">
                    <SelectValue placeholder="Availability" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">All Availability</SelectItem>
                    <SelectItem value="active">Active Only</SelectItem>
                    <SelectItem value="in_stock">In Stock (&gt;5)</SelectItem>
                    <SelectItem value="low_stock">Low Stock (1–5)</SelectItem>
                    <SelectItem value="out_of_stock">Out of Stock (0)</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="w-full sm:w-44">
                <Select
                  value={sortBy}
                  onValueChange={(val) => {
                    setSortBy(val);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="bg-[#FAF8F5]/60">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">Newest First</SelectItem>
                    <SelectItem value="oldest">Oldest First</SelectItem>
                    <SelectItem value="price-low">Price: Low to High</SelectItem>
                    <SelectItem value="price-high">Price: High to Low</SelectItem>
                    <SelectItem value="stock-low">Stock: Low to High</SelectItem>
                    <SelectItem value="stock-high">Stock: High to Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </Card>

        {/* Products Table Card */}
        <Card className="border border-[#DED3C4]/60 bg-white rounded-2xl overflow-hidden shadow-xs">
          {isLoading ? (
            <div className="p-8 space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="skeleton h-14 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="p-16 text-center">
              <Tag size={40} className="text-[#C5A059]/40 mx-auto mb-3" />
              <p className="text-gray-900 font-medium text-sm">No jewellery pieces found</p>
              <p className="text-xs text-[#756A63] mt-1 font-light">Try adjusting your search criteria or add a new piece to the collection.</p>
            </div>
          ) : (
            <>
              {/* Mobile / Small Tablet Cards */}
              <div className="md:hidden divide-y divide-[#DED3C4]/50">
                {products.map((p) => (
                  <div key={p._id} className="p-4 space-y-3">
                    <div className="flex items-start gap-3">
                      <Avatar className="w-14 h-14 rounded-xl border border-[#DED3C4]/60 shrink-0">
                        <AvatarImage src={p.images?.[0]?.url} alt={p.name} />
                        <AvatarFallback className="bg-amber-50 text-[#8C6D2D] font-bold">TJ</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold text-gray-900 text-sm truncate">{p.name}</p>
                          <button
                            type="button"
                            onClick={() => toggleMutation.mutate(p._id)}
                            disabled={toggleMutation.isPending}
                            className="shrink-0 cursor-pointer disabled:opacity-60"
                          >
                            {p.isActive ? (
                              <Badge variant="success" className="text-[10px]">Active</Badge>
                            ) : (
                              <Badge variant="destructive" className="text-[10px]">Archived</Badge>
                            )}
                          </button>
                        </div>
                        <p className="font-mono text-[11px] text-[#756A63] mt-0.5">{p.sku || '—'}</p>
                        <p className="text-xs text-[#756A63] mt-1">
                          {p.category?.name || 'Uncategorized'} · {[p.purity, p.material].filter(Boolean).join(' ') || 'Gold'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-gray-900 text-sm">{formatPrice(p.discountPrice || p.price)}</span>
                        {p.discountPrice && (
                          <span className="text-[11px] text-gray-400 line-through">{formatPrice(p.price)}</span>
                        )}
                        {p.stock <= 5 ? (
                          <Badge variant="warning" className="text-[10px] font-bold">{p.stock} low stock</Badge>
                        ) : (
                          <span className="text-[11px] text-gray-600">{p.stock} units</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {p.isActive && (
                          <Link to={`/products/${p.slug}`} target="_blank">
                            <Button variant="ghost" size="icon-sm" className="text-gray-500 hover:text-black" title="View on storefront">
                              <Eye size={15} />
                            </Button>
                          </Link>
                        )}
                        <Link to={`/admin/products/${p._id}/edit`}>
                          <Button variant="ghost" size="icon-sm" className="text-gray-500 hover:text-[#C5A059]" title="Edit">
                            <Edit2 size={15} />
                          </Button>
                        </Link>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="text-gray-400 hover:text-red-600"
                          title="Delete piece"
                          onClick={() => setDeleteTarget(p)}
                        >
                          <Trash2 size={15} />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-[#EAE3DB]">
                      <TableHead className="text-xs text-[#777078]">Product</TableHead>
                      <TableHead className="text-xs text-[#777078]">SKU</TableHead>
                      <TableHead className="text-xs text-[#777078]">Category</TableHead>
                      <TableHead className="text-xs text-[#777078]">Price</TableHead>
                      <TableHead className="text-xs text-[#777078]">Stock</TableHead>
                      <TableHead className="text-xs text-[#777078]">Status</TableHead>
                      <TableHead className="text-xs text-[#777078]">Created</TableHead>
                      <TableHead className="text-right text-xs text-[#777078]">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {products.map((p) => (
                      <TableRow key={p._id} className="border-[#EAE3DB] hover:bg-[#FAF8F5]/70">
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="w-11 h-11 rounded-xl border border-[#EAE3DB]">
                              <AvatarImage src={p.images?.[0]?.url} alt={p.name} className="object-cover" />
                              <AvatarFallback className="bg-[#FAF5EB] text-[#8F6E2A] font-semibold">TJ</AvatarFallback>
                            </Avatar>
                            <div className="min-w-0 max-w-[200px]">
                              <p className="font-medium text-[#24171A] text-xs truncate">{p.name}</p>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                {p.isFeatured && <Badge variant="gold" className="text-[9px] px-1.5 py-0">Featured</Badge>}
                                {p.isNewArrival && <Badge variant="secondary" className="text-[9px] px-1.5 py-0">New</Badge>}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-[11px] text-[#777078]">
                          {p.sku || '—'}
                        </TableCell>
                        <TableCell>
                          <p className="font-medium text-[#24171A] text-xs">{p.category?.name || 'Uncategorized'}</p>
                          <p className="text-[11px] text-[#777078]">
                            {[p.purity, p.material].filter(Boolean).join(' · ') || 'Gold'}
                          </p>
                        </TableCell>
                        <TableCell>
                          <p className="font-semibold text-[#24171A] text-xs">{formatPrice(p.discountPrice || p.price)}</p>
                          {p.discountPrice ? (
                            <p className="text-[10px] text-[#777078] line-through">{formatPrice(p.price)}</p>
                          ) : null}
                        </TableCell>
                        <TableCell>
                          {p.stock === 0 ? (
                            <Badge variant="destructive" className="text-[10px]">Out of stock</Badge>
                          ) : p.stock <= 5 ? (
                            <Badge variant="warning" className="text-[10px]">
                              {p.stock} low stock
                            </Badge>
                          ) : (
                            <span className="text-xs font-medium text-[#24171A]">{p.stock} units</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <button
                            type="button"
                            onClick={() => toggleMutation.mutate(p._id)}
                            disabled={toggleMutation.isPending}
                            className="cursor-pointer disabled:opacity-60"
                          >
                            {p.isActive ? (
                              <Badge variant="success" className="cursor-pointer hover:opacity-80">
                                Active
                              </Badge>
                            ) : (
                              <Badge variant="destructive" className="cursor-pointer hover:opacity-80">
                                Archived
                              </Badge>
                            )}
                          </button>
                        </TableCell>
                        <TableCell className="text-xs text-[#777078] whitespace-nowrap">
                          {formatDate(p.createdAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            {p.isActive && (
                              <Link to={`/products/${p.slug}`} target="_blank">
                                <Button variant="ghost" size="icon-sm" className="text-[#777078] hover:text-[#24171A]" title="View on storefront">
                                  <Eye size={14} />
                                </Button>
                              </Link>
                            )}
                            <Link to={`/admin/products/${p._id}/edit`}>
                              <Button variant="ghost" size="icon-sm" className="text-[#777078] hover:text-[#C69B45]" title="Edit product">
                                <Edit2 size={14} />
                              </Button>
                            </Link>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              className="text-[#777078] hover:text-red-600"
                              title="Delete product"
                              onClick={() => setDeleteTarget(p)}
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

      {/* Delete Confirmation Modal */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open && !deleteMutation.isPending) setDeleteTarget(null); }}>
        <DialogContent className="w-[92vw] sm:max-w-md rounded-2xl">
          <DialogHeader>
            <div className="flex items-center gap-2.5 text-red-400">
              <AlertTriangle size={18} />
              <DialogTitle>Delete Jewellery Piece</DialogTitle>
            </div>
            <DialogDescription className="pt-2 text-xs leading-relaxed text-[#D8CCC2]">
              Are you sure you want to permanently delete{' '}
              <span className="font-semibold text-[#F3E7C4]">"{deleteTarget?.name}"</span>{' '}
              (SKU: <span className="font-mono">{deleteTarget?.sku || 'N/A'}</span>)? This action removes the product from the database and storefront.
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
              onClick={handleConfirmDelete}
              className="bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
            >
              {deleteMutation.isPending ? 'Deleting...' : 'Delete Permanently'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
