"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  Check,
  Home,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  deleteUserAddressAction,
  getUserAddressesAction,
  SavedAddress,
  saveUserAddressAction,
  setDefaultAddressAction,
} from "@/app/actions/user/addresses";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/app/components/ui/alert-dialog";
import { logger } from "@/utils/logger";
import { useAuthContext } from "@/app/AuthContextProvider";
import { useLocaleContext } from "@/app/LocaleContextProvider";
import { LoadingSpinner } from "@/app/components/LoadingSpinner";

const SHIPPING_COUNTRIES = [
  { code: "TR", name: "Türkiye (TR)" },
  { code: "US", name: "United States (US)" },
  { code: "GB", name: "United Kingdom (GB)" },
  { code: "DE", name: "Germany (DE)" },
  { code: "FR", name: "France (FR)" },
  { code: "NL", name: "Netherlands (NL)" },
  { code: "CA", name: "Canada (CA)" },
  { code: "AU", name: "Australia (AU)" },
] as const;

const COUNTRY_NAME_MAP = new Map<string, string>(
  SHIPPING_COUNTRIES.map((c) => [c.code, c.name]),
);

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

function getLabelIcon(label: string) {
  const normalized = label.trim().toLowerCase();
  if (normalized === "home" || normalized === "ev") {
    return Home;
  }
  if (
    normalized === "office" ||
    normalized === "work" ||
    normalized === "iş" ||
    normalized === "is"
  ) {
    return Briefcase;
  }
  return MapPin;
}

export default function AddressesPage() {
  const { user } = useAuthContext();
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

  const sortedAddresses = useMemo(
    () =>
      [...addresses].sort(
        (a, b) => Number(Boolean(b.isDefault)) - Number(Boolean(a.isDefault)),
      ),
    [addresses],
  );

  const labelPresets = [
    { value: t("address.presetHome"), icon: Home },
    { value: t("address.presetOffice"), icon: Briefcase },
    { value: t("address.presetOther"), icon: MapPin },
  ];

  function openCreate() {
    setForm({
      ...EMPTY_FORM,
      label: t("address.presetHome"),
      fullName: user?.fullName ?? "",
      phone: user?.phone ?? "",
      isDefault: addresses.length === 0,
    });
    setShowForm(true);
  }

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
      country: address.country || "TR",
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
    <div className="max-w-5xl mx-auto px-2 sm:px-4 py-4 sm:py-6 space-y-6 min-h-[70vh]">
      <div className="rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/user"
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            {t("address.backToAccount")}
          </Link>
          <div className="flex items-center gap-2.5 mt-1.5">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-zinc-50 tracking-tight">
              {t("address.title")}
            </h1>
            {addresses.length > 0 && (
              <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-indigo-50 dark:bg-indigo-950/60 px-2 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                {addresses.length}
              </span>
            )}
          </div>
          <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
            {t("address.subtitle")}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors shrink-0 cursor-pointer"
        >
          <Plus size={16} aria-hidden="true" />
          {t("address.addNew")}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-indigo-200 dark:border-indigo-900/70 bg-white dark:bg-zinc-900 p-5 sm:p-7 shadow-sm space-y-5 animate-slide-down"
        >
          <div className="flex items-center justify-between border-b border-gray-100 dark:border-zinc-800 pb-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-zinc-50">
              {form.id ? t("address.formEditTitle") : t("address.formAddTitle")}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              aria-label={t("address.cancel")}
              className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 cursor-pointer"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-2.5">
            <span className="block text-sm font-medium text-gray-700 dark:text-zinc-300">
              {t("address.label")}
            </span>
            <div className="flex flex-wrap gap-2">
              {labelPresets.map((preset) => {
                const PresetIcon = preset.icon;
                const active =
                  form.label.trim().toLowerCase() ===
                  preset.value.toLowerCase();
                return (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() =>
                      setForm((f) => ({ ...f, label: preset.value }))
                    }
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-gray-300 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-950 text-gray-700 dark:text-zinc-300 hover:border-indigo-400"
                    }`}
                  >
                    <PresetIcon size={13} aria-hidden="true" />
                    {preset.value}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              value={form.label}
              required
              maxLength={40}
              aria-label={t("address.label")}
              onChange={(e) =>
                setForm((f) => ({ ...f, label: e.target.value }))
              }
              className="w-full sm:max-w-xs rounded-xl border border-gray-300 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-950 px-3.5 py-2.5 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputField
              label={t("address.fullName")}
              value={form.fullName}
              required
              autoComplete="name"
              onChange={(v) => setForm((f) => ({ ...f, fullName: v }))}
            />
            <InputField
              label={t("address.phone")}
              value={form.phone}
              type="tel"
              autoComplete="tel"
              placeholder="+90 555 123 4567"
              onChange={(v) => setForm((f) => ({ ...f, phone: v }))}
            />
          </div>

          <InputField
            label={t("address.line1")}
            value={form.line1}
            required
            autoComplete="address-line1"
            onChange={(v) => setForm((f) => ({ ...f, line1: v }))}
          />
          <InputField
            label={t("address.line2")}
            value={form.line2}
            autoComplete="address-line2"
            onChange={(v) => setForm((f) => ({ ...f, line2: v }))}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="block space-y-1.5 text-sm">
              <span className="font-medium text-gray-700 dark:text-zinc-300">
                {t("address.country")}
              </span>
              <select
                value={form.country}
                required
                onChange={(e) =>
                  setForm((f) => ({ ...f, country: e.target.value }))
                }
                className="w-full rounded-xl border border-gray-300 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-950 px-3.5 py-2.5 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {SHIPPING_COUNTRIES.map((country) => (
                  <option key={country.code} value={country.code}>
                    {country.name}
                  </option>
                ))}
              </select>
            </label>
            <InputField
              label={t("address.city")}
              value={form.city}
              required
              autoComplete="address-level2"
              onChange={(v) => setForm((f) => ({ ...f, city: v }))}
            />
            <InputField
              label={t("address.state")}
              value={form.state}
              autoComplete="address-level1"
              onChange={(v) => setForm((f) => ({ ...f, state: v }))}
            />
            <InputField
              label={t("address.postalCode")}
              value={form.postalCode}
              required
              autoComplete="postal-code"
              onChange={(v) => setForm((f) => ({ ...f, postalCode: v }))}
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-gray-100 dark:border-zinc-800 pt-4">
            <label className="inline-flex items-center gap-2.5 text-sm text-gray-700 dark:text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isDefault}
                onChange={(e) =>
                  setForm((f) => ({ ...f, isDefault: e.target.checked }))
                }
                className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>{t("address.setDefault")}</span>
            </label>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl border border-gray-300 dark:border-zinc-700 px-4 py-2 text-sm font-semibold text-gray-700 dark:text-zinc-200 hover:bg-gray-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                {t("address.cancel")}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 px-5 py-2 text-sm font-semibold text-white cursor-pointer"
              >
                <Check size={15} aria-hidden="true" />
                {saving ? t("common.loading") : t("address.save")}
              </button>
            </div>
          </div>
        </form>
      )}

      {sortedAddresses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 py-16 px-6 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 dark:bg-zinc-800 text-gray-400 dark:text-zinc-500">
            <MapPin size={28} aria-hidden="true" />
          </div>
          <p className="text-sm font-medium text-gray-600 dark:text-zinc-400">
            {t("address.empty")}
          </p>
          {!showForm && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
            >
              <Plus size={16} aria-hidden="true" />
              {t("address.addFirst")}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {sortedAddresses.map((addr) => {
            const LabelIcon = getLabelIcon(addr.label);
            const countryDisplay =
              COUNTRY_NAME_MAP.get(addr.country.toUpperCase()) ?? addr.country;
            return (
              <article
                key={addr.id}
                className={`rounded-2xl border bg-white dark:bg-zinc-900 p-5 sm:p-6 shadow-xs transition-all flex flex-col justify-between gap-4 ${
                  addr.isDefault
                    ? "border-indigo-400 dark:border-indigo-600 ring-1 ring-indigo-500/20"
                    : "border-gray-200 dark:border-zinc-800 hover:border-gray-300 dark:hover:border-zinc-700"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          addr.isDefault
                            ? "bg-indigo-600 text-white"
                            : "bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-300"
                        }`}
                      >
                        <LabelIcon size={18} aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="font-bold text-gray-900 dark:text-zinc-50 truncate">
                          {addr.label}
                        </h2>
                        <p className="text-sm font-medium text-gray-700 dark:text-zinc-300 truncate">
                          {addr.fullName}
                        </p>
                      </div>
                    </div>
                    {addr.isDefault && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 shrink-0">
                        <Star size={11} className="fill-current" />
                        {t("address.default")}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1 text-sm text-gray-600 dark:text-zinc-400 leading-relaxed pl-1">
                    <p>{addr.line1}</p>
                    {addr.line2 && <p>{addr.line2}</p>}
                    <p>
                      {[addr.city, addr.state, addr.postalCode]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                    <p className="font-medium text-gray-800 dark:text-zinc-200">
                      {countryDisplay}
                    </p>
                    {addr.phone && (
                      <p className="inline-flex items-center gap-1.5 pt-1 text-xs text-gray-500 dark:text-zinc-400">
                        <Phone size={12} aria-hidden="true" />
                        <span>{addr.phone}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 border-t border-gray-100 dark:border-zinc-800 pt-3.5 text-xs font-semibold">
                  {!addr.isDefault && (
                    <button
                      type="button"
                      onClick={() => handleSetDefault(addr.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 px-2.5 py-1.5 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-950 transition-colors cursor-pointer"
                    >
                      <Star size={12} aria-hidden="true" />
                      {t("address.setDefault")}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEdit(addr)}
                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 dark:border-zinc-700 px-2.5 py-1.5 text-gray-700 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    <Pencil size={12} aria-hidden="true" />
                    {t("address.edit")}
                  </button>

                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer ml-auto"
                      >
                        <Trash2 size={12} aria-hidden="true" />
                        {t("address.delete")}
                      </button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          {t("address.deleteConfirmTitle")}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          {t("address.deleteConfirmDesc")}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>
                          {t("address.cancel")}
                        </AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => handleDelete(addr.id)}
                          className="bg-rose-600 hover:bg-rose-700 text-white"
                        >
                          {t("address.delete")}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </article>
            );
          })}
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
  type = "text",
  placeholder,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
}) {
  return (
    <label className="block space-y-1.5 text-sm">
      <span className="font-medium text-gray-700 dark:text-zinc-300">
        {label}
      </span>
      <input
        type={type}
        value={value}
        required={required}
        placeholder={placeholder}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-gray-300 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-950 px-3.5 py-2.5 text-sm text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />
    </label>
  );
}
