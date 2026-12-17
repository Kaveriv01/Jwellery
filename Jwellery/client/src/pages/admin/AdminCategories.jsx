import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { Trash2, Edit2, Upload, FolderOpen, AlertTriangle, Search } from 'lucide-react';
import { categoryService } from '../../services/otherServices';
import { getErrorMessage } from '../../lib/utils';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import { toast } from 'sonner';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function AdminCategories() {
  const queryClient = useQueryClient();
  const [editingCategory, setEditingCategory] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [filePreview, setFilePreview] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => categoryService.getAll().then((r) => r.data),
  });

  const categories = data?.categories || [];
  const filteredCategories = categories.filter((cat) => {
    const matchesSearch =
      !search.trim() ||
      cat.name?.toLowerCase().includes(search.trim().toLowerCase()) ||
      cat.description?.toLowerCase().includes(search.trim().toLowerCase());
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' ? cat.isActive !== false : cat.isActive === false);
    return matchesSearch && matchesStatus;
  });

  useEffect(() => {
    return () => {
      if (filePreview) URL.revokeObjectURL(filePreview);
    };
  }, [filePreview]);

  const invalidateCategories = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    queryClient.invalidateQueries({ queryKey: ['categories'] });
  };

  const createMutation = useMutation({
    mutationFn: (formData) => categoryService.create(formData),
    onSuccess: () => {
      invalidateCategories();
      toast.success('Category created successfully!');
      resetForm();
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to create category.'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, formData }) => categoryService.update(id, formData),
    onSuccess: () => {
      invalidateCategories();
      toast.success('Category updated successfully!');
      resetForm();
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to update category.'),
  });

  const toggleStatusMutation = useMutation({
    mutationFn: (cat) => categoryService.update(cat._id, { isActive: cat.isActive === false }),
    onSuccess: () => {
      invalidateCategories();
      toast.success('Category status updated.');
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to update status.'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => categoryService.delete(id),
    onSuccess: () => {
      invalidateCategories();
      setDeleteTarget(null);
      toast.success('Category deleted.');
    },
    onError: (err) => toast.error(getErrorMessage(err) || 'Failed to delete category.'),
  });

  const resetForm = () => {
    setEditingCategory(null);
    setName('');
    setDescription('');
    setImageUrl('');
    if (filePreview) URL.revokeObjectURL(filePreview);
    setImageFile(null);
    setFilePreview('');
  };

  const handleEdit = (cat) => {
    setEditingCategory(cat);
    setName(cat.name);
    setDescription(cat.description || '');
    setImageUrl(cat.image?.url || '');
    if (filePreview) URL.revokeObjectURL(filePreview);
    setImageFile(null);
    setFilePreview('');
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (filePreview) URL.revokeObjectURL(filePreview);
    setImageFile(file);
    setFilePreview(URL.createObjectURL(file));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Category name is required');
      return;
    }

    const fd = new FormData();
    fd.append('name', name.trim());
    fd.append('description', description.trim());
    if (imageFile) {
      fd.append('image', imageFile);
    } else if (imageUrl.trim()) {
      fd.append('imageUrl', imageUrl.trim());
    }

    if (editingCategory) {
      updateMutation.mutate({ id: editingCategory._id, formData: fd });
    } else {
      createMutation.mutate(fd);
    }
  };

  return (
    <>
      <Helmet><title>Categories — Tarini Admin</title></Helmet>

      <div className="space-y-6 max-w-7xl mx-auto">
        <AdminPageHeader
          title="Categories"
          subtitle="Organize jewellery categories, descriptions, images, and visibility."
          badge={`${categories.length} Categories`}
          breadcrumbs={[{ label: 'Categories' }]}
        />

        {/* Search & Filter Bar */}
        <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-4 shadow-xs">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#777078]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search categories..."
                className="pl-9 h-10 bg-[#FAF8F5]/60 border-[#EAE3DB] text-xs rounded-xl"
              />
            </div>
            <div className="w-full sm:w-44">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="bg-[#FAF8F5]/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="active">Active Only</SelectItem>
                  <SelectItem value="inactive">Inactive Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </Card>

        {/* 2-Column Layout: Form on Left, Category Grid on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Form Card */}
          <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-4 sm:p-6 shadow-xs h-fit">
            <CardHeader className="p-0 mb-4">
              <CardTitle className="font-serif text-lg text-[#24171A] font-normal">
                {editingCategory ? 'Edit Category' : 'Add Category'}
              </CardTitle>
              <CardDescription className="text-xs text-[#777078]">
                Set category name, description, and image.
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="cat-name" className="text-xs font-semibold text-gray-800">
                  Category Name *
                </Label>
                <Input
                  id="cat-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Royal Solitaires"
                  required
                  className="h-10 text-xs rounded-xl border-[#DED3C4]"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cat-desc" className="text-xs font-semibold text-gray-800">
                  Editorial Description
                </Label>
                <textarea
                  id="cat-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the craftsmanship and stone setting..."
                  rows={3}
                  className="w-full p-3 bg-white border border-[#DED3C4] rounded-xl text-xs outline-none focus:border-[#C5A059] resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cat-img" className="text-xs font-semibold text-gray-800">
                  Showcase Image URL (Optional)
                </Label>
                <Input
                  id="cat-img"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="h-10 text-xs rounded-xl border-[#DED3C4]"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cat-file" className="text-xs font-semibold text-gray-800 flex items-center gap-1.5">
                  <Upload size={13} className="text-[#8C6D2D]" /> Or Upload Image File
                </Label>
                <input
                  id="cat-file"
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="w-full text-xs text-[#756A63] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#1F1517] file:text-[#C5A059] cursor-pointer"
                />
              </div>

              {(filePreview || imageUrl) && (
                <div className="w-full h-32 rounded-xl overflow-hidden border border-[#DED3C4]">
                  <img src={filePreview || imageUrl} alt="Preview" className="w-full h-full object-cover" />
                </div>
              )}

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <Button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="flex-1 bg-[#1F1517] hover:bg-[#2B0E14] text-[#C5A059] font-semibold text-xs tracking-wider uppercase h-10 rounded-xl cursor-pointer"
                >
                  {editingCategory ? 'Save Category' : '+ Add Category'}
                </Button>
                {editingCategory && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetForm}
                    className="h-10 text-xs rounded-xl cursor-pointer"
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </Card>

          {/* Existing Categories Cards on Right */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="font-serif text-lg text-[#24171A] font-normal">
              Categories ({filteredCategories.length})
            </h2>
            {isLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="skeleton h-56 rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : filteredCategories.length === 0 ? (
              <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-12 text-center">
                <FolderOpen size={36} className="text-[#C69B45]/50 mx-auto mb-2" />
                <p className="text-sm font-medium text-[#24171A]">No matching categories found</p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredCategories.map((cat) => (
                  <Card key={cat._id} className="border border-[#EAE3DB] bg-white rounded-2xl overflow-hidden shadow-xs hover:border-[#C69B45]/60 transition-all group flex flex-col justify-between">
                    <div className="relative h-40 overflow-hidden bg-gray-100">
                      <img
                        src={cat.image?.url || 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&q=80&w=500'}
                        alt={cat.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
                      <div className="absolute top-2.5 right-2.5">
                        <button
                          type="button"
                          onClick={() => toggleStatusMutation.mutate(cat)}
                          disabled={toggleStatusMutation.isPending}
                          className="cursor-pointer"
                          title="Toggle active status"
                        >
                          <Badge variant={cat.isActive === false ? 'destructive' : 'success'} className="text-[10px]">
                            {cat.isActive === false ? 'Inactive' : 'Active'}
                          </Badge>
                        </button>
                      </div>
                      <div className="absolute bottom-3 left-3 right-3 text-white">
                        <p className="font-serif text-lg font-normal">{cat.name}</p>
                        <p className="text-[10px] text-white/75 font-mono">/category/{cat.slug}</p>
                      </div>
                    </div>
                    <CardContent className="p-4 space-y-2">
                      <p className="text-xs text-[#777078] line-clamp-2">
                        {cat.description || 'Handcrafted gold and diamond jewellery collection.'}
                      </p>
                      <div className="flex items-center justify-between pt-2 border-t border-[#EAE3DB]">
                        <Badge variant="gold" className="text-[10px]">
                          {cat.productCount ?? 0} Products
                        </Badge>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => handleEdit(cat)}
                            className="text-[#8C6D2D] hover:bg-amber-50"
                            title="Edit collection"
                          >
                            <Edit2 size={13} />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => setDeleteTarget(cat)}
                            className="text-gray-400 hover:text-red-600 hover:bg-red-50"
                            title="Delete collection"
                          >
                            <Trash2 size={13} />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Category Confirmation */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open && !deleteMutation.isPending) setDeleteTarget(null); }}>
        <DialogContent className="w-[92vw] sm:max-w-md rounded-2xl">
          <DialogHeader>
            <div className="flex items-center gap-2 text-red-400">
              <AlertTriangle size={18} />
              <DialogTitle>Delete Collection</DialogTitle>
            </div>
            <DialogDescription className="pt-2 text-xs text-[#D8CCC2]">
              Delete the <span className="font-semibold text-[#F3E7C4]">"{deleteTarget?.name}"</span> collection? Collections with existing products cannot be deleted until their products are reassigned.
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
              {deleteMutation.isPending ? 'Deleting...' : 'Delete Collection'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
