import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Helmet } from 'react-helmet-async';
import { ArrowLeft, Upload, Trash2, X } from 'lucide-react';
import { productService } from '../../services/productService';
import { categoryService } from '../../services/otherServices';
import { MATERIAL_OPTIONS, GENDER_OPTIONS, OCCASION_OPTIONS } from '../../constants';
import { getErrorMessage } from '../../lib/utils';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import { toast } from 'sonner';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const schema = z
  .object({
    name: z.string().min(3, 'Product name must be at least 3 characters'),
    sku: z.string().min(3, 'SKU is required'),
    description: z.string().min(10, 'Description must be at least 10 characters'),
    shortDescription: z.string().max(500).optional(),
    price: z.preprocess((v) => Number(v), z.number().min(1, 'Price must be positive')),
    discountPrice: z.preprocess(
      (v) => (v === '' || v === null || v === undefined ? undefined : Number(v)),
      z.number().min(0, 'Discount price cannot be negative').optional()
    ),
    stock: z.preprocess((v) => Number(v), z.number().min(0, 'Stock cannot be negative')),
    category: z.string().min(1, 'Please select a category'),
    material: z.enum(['Gold', 'Silver', 'Platinum', 'Stainless Steel', 'Brass', 'Other'], {
      errorMap: () => ({ message: 'Select a valid material' }),
    }),
    purity: z.string().optional(),
    weight: z.preprocess(
      (v) => (v === '' || v === null || v === undefined ? undefined : Number(v)),
      z.number().min(0).optional()
    ),
    stone: z.string().optional(),
    gender: z.enum(['Women', 'Men', 'Kids', 'Unisex']).default('Women'),
    occasion: z.string().optional(),
    isFeatured: z.boolean().default(false),
    isNewArrival: z.boolean().default(false),
    isBestSeller: z.boolean().default(false),
    isTrending: z.boolean().default(false),
  })
  .refine(
    (data) => data.discountPrice === undefined || data.discountPrice === 0 || data.discountPrice < data.price,
    {
      message: 'Offer price must be less than regular price',
      path: ['discountPrice'],
    }
  );

export default function AdminEditProduct() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [imageFiles, setImageFiles] = useState([]);
  const [previews, setPreviews] = useState([]);

  const { data: productData, isLoading: productLoading } = useQuery({
    queryKey: ['admin-product', id],
    queryFn: () => productService.getById(id).then((r) => r.data),
  });

  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoryService.getAll().then((r) => r.data),
  });

  const categories = catData?.categories || [];
  const product = productData?.product;

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    if (product) {
      reset({
        name: product.name,
        sku: product.sku || '',
        description: product.description,
        shortDescription: product.shortDescription || '',
        price: product.price,
        discountPrice: product.discountPrice ?? '',
        stock: product.stock,
        category: product.category?._id || product.category || '',
        material: product.material || 'Gold',
        purity: product.purity || '',
        weight: product.weight ?? '',
        stone: product.stone || '',
        gender: product.gender || 'Women',
        occasion: product.occasion || '',
        isFeatured: Boolean(product.isFeatured),
        isNewArrival: Boolean(product.isNewArrival),
        isBestSeller: Boolean(product.isBestSeller),
        isTrending: Boolean(product.isTrending),
      });
      setCustomImageUrl(product.images?.[0]?.url || '');
    }
  }, [product, reset]);

  useEffect(() => {
    return () => {
      previews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previews]);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-products'] });
    queryClient.invalidateQueries({ queryKey: ['admin-product', id] });
    queryClient.invalidateQueries({ queryKey: ['products'] });
    queryClient.invalidateQueries({ queryKey: ['featured-products'] });
    queryClient.invalidateQueries({ queryKey: ['diamond-rings'] });
    queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
  };

  const editMutation = useMutation({
    mutationFn: (formData) => productService.update(id, formData),
    onSuccess: () => {
      toast.success('Jewellery piece specifications updated live!');
      invalidateAll();
      navigate('/admin/products');
    },
    onError: (err) => {
      toast.error(getErrorMessage(err) || 'Failed to update product.');
    },
  });

  const deleteImageMutation = useMutation({
    mutationFn: (imageId) => productService.deleteImage(id, imageId),
    onSuccess: () => {
      toast.success('Image removed.');
      invalidateAll();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err) || 'Failed to remove image.');
    },
  });

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const validFiles = [];
    for (const file of files) {
      if (!allowed.includes(file.type)) {
        toast.error(`${file.name}: Only JPEG, PNG, or WebP images are allowed.`);
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name}: Image must be under 5MB.`);
        continue;
      }
      validFiles.push(file);
    }
    if (!validFiles.length) return;
    setImageFiles((prev) => [...prev, ...validFiles].slice(0, 6));
    const newPreviews = validFiles.map((file) => URL.createObjectURL(file));
    setPreviews((prev) => [...prev, ...newPreviews].slice(0, 6));
  };

  const removePendingFile = (idx) => {
    URL.revokeObjectURL(previews[idx]);
    setImageFiles((prev) => prev.filter((_, i) => i !== idx));
    setPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const onSubmit = (data) => {
    const fd = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (key === 'discountPrice' && (value === undefined || value === null)) {
        fd.append('discountPrice', '');
        return;
      }
      if (key === 'occasion') {
        fd.append('occasion', value || '');
        return;
      }
      if (value !== undefined && value !== '' && value !== null) {
        fd.append(key, String(value));
      }
    });

    imageFiles.forEach((file) => {
      fd.append('images', file);
    });

    if (customImageUrl.trim()) {
      fd.append('imageUrl', customImageUrl.trim());
    }

    editMutation.mutate(fd);
  };

  if (productLoading) {
    return (
      <div className="max-w-4xl mx-auto py-12 space-y-4">
        <div className="skeleton h-10 w-48 rounded-xl" />
        <div className="skeleton h-96 rounded-2xl" />
      </div>
    );
  }

  return (
    <>
      <Helmet><title>Edit {product?.name || 'Piece'} — Tarini Admin</title></Helmet>

      <div className="space-y-6 max-w-4xl mx-auto">
        <AdminPageHeader
          title={`Edit: ${product?.name || 'Product'}`}
          subtitle="Update product details, pricing, stock, specifications, and images."
          badge={product?.sku ? `SKU: ${product.sku}` : undefined}
          breadcrumbs={[
            { label: 'Products', to: '/admin/products' },
            { label: 'Edit Product' },
          ]}
          actions={
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/admin/products')}
              className="border-[#EAE3DB] bg-white hover:bg-[#FAF8F5] text-xs h-9 px-3 rounded-xl gap-1.5"
            >
              <ArrowLeft size={14} /> Back to Products
            </Button>
          }
        />

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* General Information */}
          <Card className="border border-[#EAE3DB] bg-white rounded-2xl p-4 sm:p-6 shadow-xs">
            <CardHeader className="p-0 mb-5">
              <CardTitle className="font-serif text-lg text-[#24171A] font-normal">
                General Information
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="name" className="text-xs font-semibold text-gray-800">
                    Piece Name *
                  </Label>
                  <Input
                    id="name"
                    {...register('name')}
                    className="text-xs h-10 rounded-xl border-[#DED3C4]"
                  />
                  {errors.name && <p className="text-[10px] text-red-500">{errors.name.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="sku" className="text-xs font-semibold text-gray-800">
                    SKU *
                  </Label>
                  <Input
                    id="sku"
                    {...register('sku')}
                    className="font-mono text-xs h-10 rounded-xl border-[#DED3C4]"
                  />
                  {errors.sku && <p className="text-[10px] text-red-500">{errors.sku.message}</p>}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="shortDescription" className="text-xs font-semibold text-gray-800">
                  Short Tagline
                </Label>
                <Input
                  id="shortDescription"
                  {...register('shortDescription')}
                  className="text-xs h-10 rounded-xl border-[#DED3C4]"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="description" className="text-xs font-semibold text-gray-800">
                  Description *
                </Label>
                <textarea
                  id="description"
                  {...register('description')}
                  rows={4}
                  className="w-full p-3 bg-white border border-[#DED3C4] rounded-xl text-xs outline-none focus:border-[#C5A059] resize-none"
                />
                {errors.description && <p className="text-[10px] text-red-500">{errors.description.message}</p>}
              </div>
            </CardContent>
          </Card>

          {/* Pricing & Stock */}
          <Card className="border border-[#DED3C4]/60 bg-white rounded-2xl p-4 sm:p-6 shadow-xs">
            <CardHeader className="p-0 mb-5">
              <CardTitle className="font-serif text-lg text-gray-900 font-normal">
                Pricing & Stock
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="price" className="text-xs font-semibold text-gray-800">
                  Regular Price (₹) *
                </Label>
                <Input
                  id="price"
                  type="number"
                  {...register('price')}
                  className="text-xs h-10 rounded-xl border-[#DED3C4]"
                />
                {errors.price && <p className="text-[10px] text-red-500">{errors.price.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="discountPrice" className="text-xs font-semibold text-gray-800">
                  Privilege Offer Price (₹)
                </Label>
                <Input
                  id="discountPrice"
                  type="number"
                  {...register('discountPrice')}
                  className="text-xs h-10 rounded-xl border-[#DED3C4]"
                />
                {errors.discountPrice && <p className="text-[10px] text-red-500">{errors.discountPrice.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="stock" className="text-xs font-semibold text-gray-800">
                  Stock Units *
                </Label>
                <Input
                  id="stock"
                  type="number"
                  {...register('stock')}
                  className="text-xs h-10 rounded-xl border-[#DED3C4]"
                />
                {errors.stock && <p className="text-[10px] text-red-500">{errors.stock.message}</p>}
              </div>
            </CardContent>
          </Card>

          {/* Classification & Specifications */}
          <Card className="border border-[#DED3C4]/60 bg-white rounded-2xl p-4 sm:p-6 shadow-xs">
            <CardHeader className="p-0 mb-5">
              <CardTitle className="font-serif text-lg text-gray-900 font-normal">
                Metallurgy & Gemmology Specifications
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="category" className="text-xs font-semibold text-gray-800">
                  Category *
                </Label>
                <Select
                  value={watch('category') || ''}
                  onValueChange={(val) => setValue('category', val, { shouldValidate: true })}
                >
                  <SelectTrigger id="category">
                    <SelectValue placeholder="Select Category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c._id} value={c._id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.category && <p className="text-[10px] text-red-500">{errors.category.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="material" className="text-xs font-semibold text-gray-800">
                  Metal Material *
                </Label>
                <Select
                  value={watch('material') || 'Gold'}
                  onValueChange={(val) => setValue('material', val, { shouldValidate: true })}
                >
                  <SelectTrigger id="material">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[...MATERIAL_OPTIONS, 'Other'].map((mat) => (
                      <SelectItem key={mat} value={mat}>
                        {mat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.material && <p className="text-[10px] text-red-500">{errors.material.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="purity" className="text-xs font-semibold text-gray-800">
                  Purity / Finish
                </Label>
                <Input
                  id="purity"
                  {...register('purity')}
                  className="text-xs h-10 rounded-xl border-[#DED3C4]"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="stone" className="text-xs font-semibold text-gray-800">
                  Primary Gemstone
                </Label>
                <Input
                  id="stone"
                  {...register('stone')}
                  className="text-xs h-10 rounded-xl border-[#DED3C4]"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="weight" className="text-xs font-semibold text-gray-800">
                  Gross Weight (Grams)
                </Label>
                <Input
                  id="weight"
                  type="number"
                  step="0.01"
                  {...register('weight')}
                  className="text-xs h-10 rounded-xl border-[#DED3C4]"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="gender" className="text-xs font-semibold text-gray-800">
                  Collection For
                </Label>
                <Select
                  value={watch('gender') || 'Women'}
                  onValueChange={(val) => setValue('gender', val, { shouldValidate: true })}
                >
                  <SelectTrigger id="gender">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {GENDER_OPTIONS.map((g) => (
                      <SelectItem key={g} value={g}>
                        {g}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="occasion" className="text-xs font-semibold text-gray-800">
                  Occasion
                </Label>
                <Select
                  value={watch('occasion') || '__any__'}
                  onValueChange={(val) => setValue('occasion', val === '__any__' ? '' : val)}
                >
                  <SelectTrigger id="occasion">
                    <SelectValue placeholder="Any Occasion" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__any__">Any Occasion</SelectItem>
                    {OCCASION_OPTIONS.map((o) => (
                      <SelectItem key={o} value={o}>
                        {o}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Visual Photography */}
          <Card className="border border-[#DED3C4]/60 bg-white rounded-2xl p-4 sm:p-6 shadow-xs">
            <CardHeader className="p-0 mb-4">
              <CardTitle className="font-serif text-lg text-[#24171A] font-normal">
                Product Images
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 space-y-4">
              {product?.images?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-gray-800 mb-2">Current Saved Images</p>
                  <div className="flex flex-wrap gap-3">
                    {product.images.map((img) => (
                      <div key={img._id} className="relative w-24 h-24 rounded-xl overflow-hidden border border-[#DED3C4]">
                        <img src={img.url} alt={img.alt || product.name} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => deleteImageMutation.mutate(img._id)}
                          disabled={deleteImageMutation.isPending}
                          className="absolute top-1 right-1 bg-black/70 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                          title="Delete saved image"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="custom-url" className="text-xs font-semibold text-gray-800">
                  Primary Direct Image URL
                </Label>
                <Input
                  id="custom-url"
                  value={customImageUrl}
                  onChange={(e) => setCustomImageUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="text-xs h-10 rounded-xl border-[#DED3C4]"
                />
              </div>

              <div className="border-2 border-dashed border-[#DED3C4] rounded-2xl p-4 sm:p-6 text-center hover:border-[#C5A059] transition-colors bg-amber-50/20">
                <Upload size={24} className="text-[#8C6D2D] mx-auto mb-2" />
                <p className="text-xs font-medium text-gray-800">Upload additional photography (JPEG, PNG, WebP)</p>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  onChange={handleImageChange}
                  className="mt-3 w-full max-w-xs mx-auto text-xs text-[#756A63] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#1F1517] file:text-[#C5A059] cursor-pointer"
                />
              </div>

              {previews.length > 0 && (
                <div className="flex flex-wrap gap-3">
                  {previews.map((src, idx) => (
                    <div key={src} className="relative w-24 h-24 rounded-xl overflow-hidden border border-[#DED3C4]">
                      <img src={src} alt={`New upload ${idx + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removePendingFile(idx)}
                        className="absolute top-1 right-1 bg-black/70 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Merchandising Badges */}
          <Card className="border border-[#DED3C4]/60 bg-white rounded-2xl p-4 sm:p-6 shadow-xs">
            <CardHeader className="p-0 mb-4">
              <CardTitle className="font-serif text-lg text-[#24171A] font-normal">
                Storefront Visibility
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 flex flex-wrap gap-6 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" {...register('isNewArrival')} className="accent-[#C5A059] w-4 h-4" />
                <span className="font-medium text-gray-800">New In Showcase</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" {...register('isFeatured')} className="accent-[#C5A059] w-4 h-4" />
                <span className="font-medium text-gray-800">Editorial Featured</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" {...register('isBestSeller')} className="accent-[#C5A059] w-4 h-4" />
                <span className="font-medium text-gray-800">Best Seller</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" {...register('isTrending')} className="accent-[#C5A059] w-4 h-4" />
                <span className="font-medium text-gray-800">Trending Now</span>
              </label>
            </CardContent>
          </Card>

          {/* Submit Actions */}
          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/admin/products')}
              className="text-xs h-11 px-6 rounded-xl"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={editMutation.isPending}
              className="bg-[#1F1517] hover:bg-[#2B0E14] text-[#C5A059] font-semibold text-xs tracking-wider uppercase h-11 px-8 rounded-xl shadow-md cursor-pointer"
            >
              {editMutation.isPending ? 'Saving Changes...' : 'Save & Publish Live'}
            </Button>
          </div>
        </form>
      </div>
    </>
  );
}
