import useSellerGuard from '../useSellerGuard';
import { useId, useMemo, useState } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ChevronLeft } from 'lucide-react';
import { toast } from 'sonner';
import ConfirmDialog from '../../../components/ConfirmDialog';
import PhotoGrid from '../../../components/PhotoGrid';
import Button from '../../../components/ui/Button';
import Select from '../../../components/ui/Select';
import Switch from '../../../components/ui/Switch';
import Textarea from '../../../components/ui/Textarea';
import { shouldToast, userMessage } from '../../../lib/errors';
import { isFashionCategory, templateFor } from '../../../lib/productDetailTemplates';
import { useCategories } from '../../../queries/catalog';
import { useGrievanceConfig } from '../../../queries/grievance';
import { useDeleteProduct, useRemoveProductImage, useSaveProduct, useUploadProductImage } from '../../../queries/seller';
import FormAlert from '../../auth/FormAlert';
import TextField from '../../auth/TextField';
import ContentConsent from '../ContentConsent';
import { groupLeafCategories } from '../onboarding/onboardingModel';
import { SWITCH_ROW } from '../switchRow';
import ProductDeliveryField from './ProductDeliveryField';
import ProductDetailsEditor from './ProductDetailsEditor';
import ProductFormLoading from './ProductFormLoading';
import { formToProductInput, PRODUCT_IMAGES_MAX, prefillDetails, productSchema, productToForm } from './productModel';

/**
 * Shared product form for onboarding and the dashboard. Save before adding photos.
 * @param {{ business: import('../../../services/contract.js').MyBusiness, productId: string|null, onClose: () => void }} props
 */
export default function ProductForm({ business, productId, onClose }) {
  const id = useId();
  const [currentId, setCurrentId] = useState(productId);
  const product = business.products.find((p) => p.id === currentId) ?? null;
  const categories = useCategories();
  const saveProduct = useSaveProduct();
  const deleteProduct = useDeleteProduct();
  const uploadImage = useUploadProductImage();
  const removeImage = useRemoveProductImage();
  const [failure, setFailure] = useState(null);
  const [justSaved, setJustSaved] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [photosBusy, setPhotosBusy] = useState(false);
  const config = useGrievanceConfig();
  const [accepted, setAccepted] = useState(null);
  const [savedConsent, setSavedConsent] = useState(null);
  const version = config.data?.version;
  const canConfirm = config.isSuccess && (!version || accepted === version);
  const canUpload = config.isSuccess && (!version || savedConsent === version);

  const [defaults] = useState(() => {
    const values = productToForm(product, business);
    if (values.details.length === 0) {
      values.details = prefillDetails([], templateFor(values.categorySlug || business.categorySlug)) ?? [];
    }
    return values;
  });
  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    reset,
    control,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({ resolver: zodResolver(productSchema), defaultValues: defaults });
  const { fields, append, remove, replace } = useFieldArray({ control, name: 'details' });
  const [categorySlug, availableToday, isActive, deliveryMode, deliveryAvailable, pickupAvailable, deliveryTime] = useWatch({
    control,
    name: ['categorySlug', 'availableToday', 'isActive', 'deliveryMode', 'deliveryAvailable', 'pickupAvailable', 'deliveryTime'],
  });
  const { groups, singles } = useMemo(() => groupLeafCategories(categories.data ?? []), [categories.data]);
  const set = (name, value) => setValue(name, value, { shouldDirty: true, shouldValidate: true });

  useSellerGuard(isDirty || photosBusy || isSubmitting);
  function requestClose() {
    if (photosBusy || isSubmitting || deleteProduct.isPending) return;
    if (isDirty) setConfirmLeave(true);
    else onClose();
  }

  async function onValid(values) {
    if (!canConfirm || photosBusy || saveProduct.isPending || deleteProduct.isPending) return;
    setFailure(null);
    try {
      const saved = await saveProduct.mutateAsync({ ...formToProductInput(values, currentId), consentVersion: version });
      setCurrentId(saved.id);
      setSavedConsent(version);
      setAccepted(null);
      setJustSaved(true);
      reset(values);
    } catch (err) {
      setFailure(err);
    }
  }
  async function handleDelete() {
    try {
      await deleteProduct.mutateAsync(currentId);
      setConfirmDelete(false);
      onClose();
    } catch (err) {
      setConfirmDelete(false);
      // Network / forbidden / unknown errors already raise the global toast.
      if (!shouldToast(err)) toast.error(userMessage(err));
    }
  }

  // The category select reads its value once, when it mounts, so wait until the options exist.
  if (categories.data === undefined) {
    return <ProductFormLoading error={categories.isError ? categories.error : undefined} onRetry={() => categories.refetch()} onClose={onClose} />;
  }

  return (
    <form onSubmit={handleSubmit(onValid)} noValidate className="mx-auto flex w-full lg:max-w-2xl flex-col gap-5">
      <div className="flex items-center gap-2">
        <Button type="button" variant="ghost" onClick={requestClose} disabled={photosBusy || isSubmitting || deleteProduct.isPending}>
          <ChevronLeft size={18} aria-hidden="true" />
          Products
        </Button>
        <h3 className="seller-title text-2xl font-bold text-primary">{currentId ? 'Edit product' : 'Add product'}</h3>
      </div>

      {isDirty && <p role="status" className="text-sm font-semibold text-primary">Unsaved changes</p>}
      {failure && <FormAlert>{userMessage(failure)} Your entries are still here. Try saving again.</FormAlert>}
      {justSaved && !isDirty && !failure && (
        <FormAlert tone="success">
          Saved.{(product?.images.length ?? 0) === 0 ? ' Now add at least one photo.' : ''}
        </FormAlert>
      )}

      <TextField id={`${id}-name`} label="Product name" maxLength={100} error={errors.name?.message} {...register('name')} />
      <TextField
        id={`${id}-price`}
        label="Price (₹)"
        inputMode="numeric"
        placeholder="e.g. 1250"
        error={errors.price?.message}
        {...register('price')}
      />
      <Textarea id={`${id}-description`} label="Description (optional)" rows={4} maxLength={2000} error={errors.description?.message} {...register('description')} />

      <Select
        id={`${id}-category`}
        label="Category"
        {...register('categorySlug', {
          onChange: (e) => {
            const rows = prefillDetails(getValues('details'), templateFor(e.target.value || business.categorySlug));
            if (rows) replace(rows);
          },
        })}
      >
        <option value="">Same as my shop</option>
        {defaults.categorySlug === 'food' && <option hidden value="food">Keep current category</option>}
        {singles.map((c) => (
          <option key={c.slug} value={c.slug}>{c.name}</option>
        ))}
        {groups.map(({ parent, children }) => (
          <optgroup key={parent.slug} label={parent.name}>
            {children.map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}</option>
            ))}
          </optgroup>
        ))}
      </Select>

      <div className="flex flex-col gap-2">
        <p className="font-body text-sm font-semibold text-ink">Photos (up to {PRODUCT_IMAGES_MAX})</p>
        {currentId && version && !canUpload && <p className="text-sm text-muted">Confirm content rights and save to change photos.</p>}
        {currentId ? (
          <PhotoGrid
            images={product?.images ?? []}
            max={PRODUCT_IMAGES_MAX}
            noun="photo"
            disabled={!canUpload || isSubmitting || deleteProduct.isPending}
            upload={(file) => uploadImage.mutateAsync({ productId: currentId, file })}
            remove={(imageId) => removeImage.mutateAsync(imageId)}
            onBusyChange={setPhotosBusy}
          />
        ) : (
          <p className="font-body text-sm text-muted">Save your product to unlock photos. Add at least one for shop review.</p>
        )}
      </div>

      <ProductDetailsEditor
        fields={fields}
        register={register}
        append={append}
        remove={remove}
        errors={errors.details}
        fashion={isFashionCategory(categorySlug || business.categorySlug)}
      />

      <ProductDeliveryField
        id={id}
        mode={deliveryMode}
        deliveryAvailable={deliveryAvailable}
        pickupAvailable={pickupAvailable}
        deliveryTime={deliveryTime}
        onChange={set}
      />

      <div className="flex flex-col rounded-card border border-border bg-surface px-4 py-1">
        <Switch id={`${id}-today`} className={SWITCH_ROW} label="Available today" checked={availableToday} onChange={(v) => set('availableToday', v)} />
        <Switch id={`${id}-active`} className={SWITCH_ROW} label="Show this product to customers" checked={isActive} onChange={(v) => set('isActive', v)} />
      </div>

      <ContentConsent config={config} checked={Boolean(version && accepted === version)}
        onChange={(checked) => setAccepted(checked ? version : null)} />
      <div className="seller-actions">
        <Button type="submit" size="lg" className="flex-[2]" loading={isSubmitting} disabled={!canConfirm || photosBusy || deleteProduct.isPending}>
          {currentId ? 'Save changes' : 'Save product'}
        </Button>
        {currentId && (
          <Button type="button" variant="secondary" size="lg" className="flex-1" onClick={requestClose} disabled={photosBusy || isSubmitting || deleteProduct.isPending}>
            Done
          </Button>
        )}
      </div>

      {currentId && (
        <Button type="button" variant="danger" onClick={() => setConfirmDelete(true)} disabled={photosBusy || isSubmitting || deleteProduct.isPending}>
          Delete product
        </Button>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this product?"
        text="This removes the product and its photos. You can't undo it."
        confirmLabel="Delete"
        loading={deleteProduct.isPending}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
      <ConfirmDialog
        open={confirmLeave}
        title="Discard your changes?"
        text="You have changes that are not saved."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        onConfirm={onClose}
        onCancel={() => setConfirmLeave(false)}
      />
    </form>
  );
}
