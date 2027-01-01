"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MapPin, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  deleteUserAddressAction,
  getUserAddressesAction,
  SavedAddress,
  saveUserAddressAction,
  setDefaultAddressAction,
} from "@/app/actions/user/addresses";
import { logger } from "@/utils/logger";
import { useLocaleContext } from "@/app/LocaleContextProvider";
import { LoadingSpinner } from "@/app/components/LoadingSpinner";

const EMPTY_FORM = {
  id: "",
  label: "Home",
  fullName: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "TR",
  isDefault: false,
};

export default function AddressesPage() {
  const { t } = useLocaleContext();
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    let cancelled = false;
    async function loadAddresses() {
      try {
        const list = await getUserAddressesAction();
        if (!cancelled) {
          setAddresses(list);
        }
      } catch (error) {
        logger.error("AddressesPage", "Failed loading addresses", error);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    loadAddresses();
    return () => {
      cancelled = true;
    };
  }, []);

  function openEdit(address: SavedAddress) {
    setForm({
      id: address.id,
      label: address.label,
      fullName: address.fullName,
      phone: address.phone,
      line1: address.line1,
      line2: address.line2,
      city: address.city,
      state: address.state,
      postalCode: address.postalCode,
      country: address.country,
      isDefault: address.isDefault,
    });
    setShowForm(true);
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      const result = await saveUserAddressAction({
        id: form.id || undefined,
        label: form.label,
        fullName: form.fullName,
        phone: form.phone,
        line1: form.line1,
        line2: form.line2,
        city: form.city,
        state: form.state,
        postalCode: form.postalCode,
        country: form.country,
        isDefault: form.isDefault,
      });
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      setAddresses(result.addresses);
      setForm(EMPTY_FORM);
      setShowForm(false);
      toast.success(result.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(addressId: string) {
    const result = await deleteUserAddressAction(addressId);
    if (!result.success) {
      toast.error(result.message);
      return;
    }
    setAddresses(result.addresses);
    toast.success(result.message);
  }

  async function handleSetDefault(addressId: string) {
    const result = await setDefaultAddressAction(addressId);
    if (!result.success) {
      toast.error(result.message);
      return;
    }
    setAddresses(result.addresses);
    toast.success(result.message);
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6 min-h-[70vh]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href="/user"
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            ← Account
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-zinc-50 mt-1">
            {t("address.title")}
          </h1>
          <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
            {t("address.subtitle")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm(EMPTY_FORM);
            setShowForm(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-sm font-semibold text-white cursor-pointer"
        >
          <Plus size={16} aria-hidden="true" />
          {t("address.addNew")}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputField
              label="Label (Home, Office...)"
              value={form.label}
              required
              onChange={(v) => setForm((f) => ({ ...f, label: v }))}
            />
            <InputField
              label="Full Name"
              value={form.fullName}
              required
              onChange={(v) => setForm((f) => ({ ...f, fullName: v }))}
            />
            <InputField
              label="Phone"
              value={form.phone}
              onChange={(v) => setForm((f) => ({ ...f, phone: v }))}
            />
            <InputField
              label="Country"
              value={form.country}
              required
              onChange={(v) => setForm((f) => ({ ...f, country: v }))}
            />
          </div>
          <InputField
            label="Address Line 1"
            value={form.line1}
            required
            onChange={(v) => setForm((f) => ({ ...f, line1: v }))}
          />
          <InputField
            label="Address Line 2 (Optional)"
            value={form.line2}
            onChange={(v) => setForm((f) => ({ ...f, line2: v }))}
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <InputField
              label="City"
              value={form.city}
              required
              onChange={(v) => setForm((f) => ({ ...f, city: v }))}
            />
            <InputField
              label="State / District"
              value={form.state}
              onChange={(v) => setForm((f) => ({ ...f, state: v }))}
            />
            <InputField
              label="Postal Code"
              value={form.postalCode}
              required
              onChange={(v) => setForm((f) => ({ ...f, postalCode: v }))}
            />
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(e) =>
                setForm((f) => ({ ...f, isDefault: e.target.checked }))
              }
              className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
            />
            {t("address.setDefault")}
          </label>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-gray-300 dark:border-zinc-700 px-4 py-2 text-sm font-semibold text-gray-700 dark:text-zinc-200 cursor-pointer"
            >
              {t("address.cancel")}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 px-5 py-2 text-sm font-semibold text-white cursor-pointer"
            >
              {saving ? t("common.loading") : t("address.save")}
            </button>
          </div>
        </form>
      )}

      {addresses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 py-14 px-6 text-center">
          <MapPin
            size={30}
            className="mx-auto mb-3 text-gray-400"
            aria-hidden="true"
          />
          <p className="text-sm text-gray-500 dark:text-zinc-400">
            {t("address.empty")}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className="rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-sm flex flex-col justify-between gap-4"
            >
              <div className="space-y-1 text-sm text-gray-700 dark:text-zinc-300">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-bold text-gray-900 dark:text-zinc-50">
                    {addr.label}
                  </span>
                  {addr.isDefault && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                      <Star size={11} className="fill-current" />
                      {t("address.default")}
                    </span>
                  )}
                </div>
                <p className="font-medium">{addr.fullName}</p>
                {addr.phone && <p className="text-xs text-gray-500">{addr.phone}</p>}
                <p>{addr.line1}</p>
                {addr.line2 && <p>{addr.line2}</p>}
                <p>
                  {[addr.city, addr.state, addr.postalCode]
                    .filter(Boolean)
                    .join(", ")}
                </p>
                <p className="font-medium">{addr.country}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3 border-t border-gray-100 dark:border-zinc-800 pt-3 text-xs font-semibold">
                {!addr.isDefault && (
                  <button
                    type="button"
                    onClick={() => handleSetDefault(addr.id)}
                    className="text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    {t("address.setDefault")}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openEdit(addr)}
                  className="inline-flex items-center gap-1 text-gray-700 dark:text-zinc-300 hover:underline cursor-pointer"
                >
                  <Pencil size={12} aria-hidden="true" />
                  {t("address.edit")}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(addr.id)}
                  className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 hover:underline cursor-pointer ml-auto"
                >
                  <Trash2 size={12} aria-hidden="true" />
                  {t("address.delete")}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function InputField({
  label,
  value,
  onChange,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <label className="block space-y-1 text-sm">
      <span className="font-medium text-gray-700 dark:text-zinc-300">
        {label}
      </span>
      <input
        type="text"
        value={value}
        required={required}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-gray-300 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-950 px-3 py-2 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />
    </label>
  );
}
