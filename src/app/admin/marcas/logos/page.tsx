"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Upload, Trash2, Search, AlertCircle, CheckCircle, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface Brand {
  id: string;
  name: string;
  logo: string;
  active: boolean;
}

export default function AdminBrandLogosPage() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [errorId, setErrorId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    loadBrands();
  }, []);

  async function loadBrands() {
    const supabase = createClient();
    const { data } = await supabase.from("brands").select("id, name, logo, active").order("name");
    setBrands((data || []).map((b) => ({ ...b, logo: b.logo || "", active: b.active !== false })));
    setLoading(false);
  }

  async function handleUpload(brand: Brand, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingId(brand.id);
    setErrorId(null);
    setSavedId(null);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", "brand-logos");

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok || !data.url) {
        setErrorId(brand.id);
        setErrorMsg(data.error || "Error al subir el logo");
      } else {
        const supabase = createClient();
        const { error } = await supabase.from("brands").update({ logo: data.url }).eq("id", brand.id);
        if (error) {
          setErrorId(brand.id);
          setErrorMsg(error.message);
        } else {
          setBrands((prev) => prev.map((b) => (b.id === brand.id ? { ...b, logo: data.url } : b)));
          setSavedId(brand.id);
          setTimeout(() => setSavedId((v) => (v === brand.id ? null : v)), 2500);
        }
      }
    } catch {
      setErrorId(brand.id);
      setErrorMsg("Error de conexión al subir el logo");
    }
    setUploadingId(null);
    e.target.value = "";
  }

  async function handleRemoveLogo(brand: Brand) {
    setUploadingId(brand.id);
    setErrorId(null);
    const supabase = createClient();
    const { error } = await supabase.from("brands").update({ logo: "" }).eq("id", brand.id);
    if (error) {
      setErrorId(brand.id);
      setErrorMsg(error.message);
    } else {
      setBrands((prev) => prev.map((b) => (b.id === brand.id ? { ...b, logo: "" } : b)));
    }
    setUploadingId(null);
  }

  const filtered = brands.filter(
    (b) =>
      b.name.toLowerCase().includes(search.toLowerCase()) ||
      b.id.toLowerCase().includes(search.toLowerCase())
  );
  const withLogo = brands.filter((b) => b.logo).length;

  return (
    <div className="max-w-5xl">
      <div className="flex items-center gap-4 mb-2">
        <Link href="/admin/marcas" className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">Logos de Marcas</h1>
      </div>
      <p className="text-sm text-gray-500 mb-6 ml-12">
        Sube o cambia el logo de cada marca. Se muestra en el home y en el catálogo.{" "}
        <span className="text-gray-400">({withLogo} de {brands.length} con logo)</span>
      </p>

      <div className="relative mb-4">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder="Buscar marca..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
        />
      </div>

      {loading ? (
        <p className="text-gray-500 text-center py-10">Cargando...</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((brand) => (
            <div key={brand.id} className="bg-white rounded-2xl border border-gray-100 p-4">
              <div className="flex items-center gap-3">
                <div className="w-16 h-16 bg-gray-50 rounded-xl flex items-center justify-center overflow-hidden border border-gray-100 flex-shrink-0">
                  {brand.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={brand.logo} alt={brand.name} className="w-full h-full object-contain p-1" />
                  ) : (
                    <span className="text-brand font-bold text-lg">{brand.name.charAt(0)}</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-gray-900 truncate">{brand.name}</h3>
                  <p className="text-xs text-gray-400 truncate">{brand.id}</p>
                  {!brand.active && <p className="text-[10px] text-orange-500 mt-0.5">Oculta en el sitio</p>}
                </div>
              </div>

              <div className="flex items-center gap-2 mt-3">
                <label
                  className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer transition-all ${
                    uploadingId === brand.id
                      ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                      : "bg-gray-50 border border-gray-200 hover:bg-gray-100"
                  }`}
                >
                  {uploadingId === brand.id ? (
                    <>
                      <Loader2 size={14} className="animate-spin" /> Subiendo...
                    </>
                  ) : (
                    <>
                      <Upload size={14} /> {brand.logo ? "Cambiar logo" : "Subir logo"}
                    </>
                  )}
                  <input
                    ref={(el) => {
                      inputRefs.current[brand.id] = el;
                    }}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/svg+xml,image/heic,image/heif"
                    onChange={(e) => handleUpload(brand, e)}
                    className="hidden"
                    disabled={uploadingId === brand.id}
                  />
                </label>
                {brand.logo && (
                  <button
                    onClick={() => handleRemoveLogo(brand)}
                    disabled={uploadingId === brand.id}
                    title="Quitar logo"
                    className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-40"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>

              {savedId === brand.id && (
                <p className="flex items-center gap-1.5 mt-2 text-xs text-green-600">
                  <CheckCircle size={13} /> Logo guardado
                </p>
              )}
              {errorId === brand.id && (
                <p className="flex items-center gap-1.5 mt-2 text-xs text-red-500">
                  <AlertCircle size={13} /> {errorMsg}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
