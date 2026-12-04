"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import {
  AlertCircle,
  Archive,
  Banknote,
  Coffee,
  Cookie,
  CreditCard,
  Loader2,
  Minus,
  Package,
  Play,
  Plus,
  QrCode,
  ScanBarcode,
  Search,
  ShoppingBag,
  ShoppingBasket,
  ShoppingCart,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import type { CategoryOption } from "@/lib/services/category.service";
import type { PosProductDTO, ReceiptDTO } from "@/lib/services/pos.service";
import {
  LOW_STOCK_THRESHOLD,
  formatNumber,
  formatPaymentMethod,
  formatRupiah,
  formatDateTime,
} from "@/lib/utils/format";
import {
  calculateTransactionTotals,
  roundCurrency,
  roundQuantity,
} from "@/lib/utils/pos-math";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import type { PaymentMethod } from "@/lib/validations/pos";
import { ReceiptModal } from "./ReceiptModal";

interface KasirClientProps {
  initialProducts: PosProductDTO[];
  categories?: CategoryOption[];
  taxRatePercent: number;
}

interface CartItem {
  product_id: number;
  code: string;
  name: string;
  unit: string;
  price: number;
  stock: number;
  quantity: number;
  quantityText: string;
}

interface HeldTransaction {
  id: string;
  note: string;
  cart: CartItem[];
  discountInput: string;
  paymentInput: string;
  paymentMethod: PaymentMethod;
  taxRatePercent: number;
  heldAt: string;
}

const HELD_TRANSACTIONS_STORAGE_KEY = "mystore-pos-held-transactions";
const HELD_TRANSACTIONS_EVENT = "mystore-pos-held-transactions-change";
const STORAGE_ERROR_SNAPSHOT = "!mystore-storage-error!";
const QUICK_CASH_AMOUNTS = [20_000, 50_000, 100_000] as const;
const PAYMENT_METHOD_OPTIONS = [
  { value: "TUNAI", label: "Tunai", Icon: Banknote },
  { value: "QRIS", label: "QRIS", Icon: QrCode },
  { value: "DEBIT", label: "Debit / Transfer", Icon: CreditCard },
] as const;

function generateRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object";
}

function isCartItem(value: unknown): value is CartItem {
  return (
    isRecord(value) &&
    Number.isInteger(value.product_id) &&
    typeof value.code === "string" &&
    typeof value.name === "string" &&
    typeof value.unit === "string" &&
    typeof value.price === "number" &&
    Number.isFinite(value.price) &&
    typeof value.stock === "number" &&
    Number.isFinite(value.stock) &&
    typeof value.quantity === "number" &&
    Number.isFinite(value.quantity) &&
    typeof value.quantityText === "string"
  );
}

function parseHeldTransaction(
  value: unknown,
  fallbackTaxRatePercent: number
): HeldTransaction | null {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.note !== "string" ||
    typeof value.heldAt !== "string" ||
    typeof value.discountInput !== "string" ||
    typeof value.paymentInput !== "string" ||
    !Array.isArray(value.cart) ||
    !value.cart.every(isCartItem)
  ) {
    return null;
  }

  const paymentMethod =
    value.paymentMethod === "DEBIT_TRANSFER"
      ? "DEBIT"
      : value.paymentMethod;
  if (
    paymentMethod !== "TUNAI" &&
    paymentMethod !== "QRIS" &&
    paymentMethod !== "DEBIT"
  ) {
    return null;
  }

  const taxRatePercent =
    value.taxRatePercent === undefined
      ? fallbackTaxRatePercent
      : value.taxRatePercent;
  if (
    typeof taxRatePercent !== "number" ||
    !Number.isFinite(taxRatePercent) ||
    taxRatePercent < 0
  ) {
    return null;
  }

  return {
    id: value.id,
    note: value.note,
    heldAt: value.heldAt,
    cart: value.cart,
    discountInput: value.discountInput,
    paymentInput: value.paymentInput,
    paymentMethod,
    taxRatePercent,
  };
}

function createHeldTransaction(
  cart: CartItem[],
  discountInput: string,
  paymentInput: string,
  paymentMethod: PaymentMethod,
  note: string,
  taxRatePercent: number
): HeldTransaction {
  return {
    id: generateRequestId(),
    note,
    cart,
    discountInput,
    paymentInput,
    paymentMethod,
    taxRatePercent,
    heldAt: new Date().toISOString(),
  };
}

function getHeldTransactionsSnapshot(): string {
  try {
    return (
      window.localStorage.getItem(HELD_TRANSACTIONS_STORAGE_KEY) ?? "[]"
    );
  } catch {
    return STORAGE_ERROR_SNAPSHOT;
  }
}

function subscribeToHeldTransactions(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(HELD_TRANSACTIONS_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(HELD_TRANSACTIONS_EVENT, onStoreChange);
  };
}

function getServerHeldTransactionsSnapshot() {
  return "[]";
}

function getCategoryVisual(categoryName: string) {
  const lower = categoryName.toLowerCase();
  if (
    lower.includes("minum") ||
    lower.includes("kopi") ||
    lower.includes("teh")
  ) {
    return {
      Icon: Coffee,
      gradientClass: "from-sky-50 via-cyan-50/80 to-blue-100/70 text-sky-600",
    };
  }
  if (
    lower.includes("makan") ||
    lower.includes("snack") ||
    lower.includes("ringan")
  ) {
    return {
      Icon: Cookie,
      gradientClass:
        "from-amber-50 via-orange-50/80 to-amber-100/70 text-amber-600",
    };
  }
  if (lower.includes("pokok") || lower.includes("sembako")) {
    return {
      Icon: ShoppingBag,
      gradientClass:
        "from-emerald-50 via-teal-50/80 to-emerald-100/70 text-emerald-600",
    };
  }
  return {
    Icon: Package,
    gradientClass:
      "from-slate-100 via-slate-50 to-slate-200/70 text-slate-500",
  };
}

function ProductCardMedia({
  product,
  isOutOfStock,
  isLowStock,
  qtyInCart,
}: {
  product: PosProductDTO;
  isOutOfStock: boolean;
  isLowStock: boolean;
  qtyInCart: number;
}) {
  const [imgError, setImgError] = useState(false);
  const { Icon, gradientClass } = getCategoryVisual(product.category_name);
  const hasValidImage = Boolean(product.image_url) && !imgError;

  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-slate-100">
      {hasValidImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={product.image_url ?? ""}
          alt={product.name}
          onError={() => setImgError(true)}
          className={`h-full w-full object-cover transition-transform duration-300 ${
            isOutOfStock ? "grayscale" : "group-hover:scale-105"
          }`}
        />
      ) : (
        <div
          className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${gradientClass}`}
        >
          <Icon className="h-10 w-10 opacity-80 transition-transform duration-300 group-hover:scale-110" />
        </div>
      )}

      {/* Top-Left Stock Status Badge */}
      <span
        className={`absolute top-2 left-2 inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold shadow-xs backdrop-blur-xs tabular-nums ${
          isOutOfStock
            ? "border-rose-200 bg-rose-50/95 text-rose-700"
            : isLowStock
            ? "border-amber-200 bg-amber-50/95 text-amber-800"
            : "border-emerald-200 bg-white/95 text-emerald-700"
        }`}
      >
        {isOutOfStock
          ? "Habis"
          : isLowStock
          ? `Menipis: ${formatNumber(product.stock)}`
          : `Stok: ${formatNumber(product.stock)}`}
      </span>

      {/* Top-Right In-Cart Counter Pill */}
      {qtyInCart > 0 && (
        <span className="absolute top-2 right-2 inline-flex items-center rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm tabular-nums">
          {formatNumber(qtyInCart)}x
        </span>
      )}
    </div>
  );
}

export function KasirClient({
  initialProducts,
  categories = [],
  taxRatePercent,
}: KasirClientProps) {
  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Pencarian produk & barcode
  const [products, setProducts] = useState<PosProductDTO[]>(initialProducts);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [isSearching, setIsSearching] = useState(false);
  const [barcodeInput, setBarcodeInput] = useState("");
  const [isScanningBarcode, setIsScanningBarcode] = useState(false);

  // Keranjang & pembayaran
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discountInput, setDiscountInput] = useState("0");
  const [paymentInput, setPaymentInput] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("TUNAI");
  const [isHeldListOpen, setIsHeldListOpen] = useState(false);
  const [isHoldNoteOpen, setIsHoldNoteOpen] = useState(false);
  const [holdNote, setHoldNote] = useState("");
  const [requestId, setRequestId] = useState<string>(() => generateRequestId());

  // Status UI
  const [feedback, setFeedback] = useState<{
    type: "success" | "danger";
    message: string;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [receipt, setReceipt] = useState<ReceiptDTO | null>(null);

  const heldTransactionsSnapshot = useSyncExternalStore(
    subscribeToHeldTransactions,
    getHeldTransactionsSnapshot,
    getServerHeldTransactionsSnapshot
  );
  const { heldTransactions, hasHeldStorageError } = useMemo(() => {
    if (heldTransactionsSnapshot === STORAGE_ERROR_SNAPSHOT) {
      return { heldTransactions: [], hasHeldStorageError: true };
    }

    try {
      const parsed: unknown = JSON.parse(heldTransactionsSnapshot);
      if (!Array.isArray(parsed)) {
        return { heldTransactions: [], hasHeldStorageError: true };
      }
      const heldTransactions = parsed.map((item) =>
        parseHeldTransaction(item, taxRatePercent)
      );
      if (heldTransactions.some((item) => item === null)) {
        return { heldTransactions: [], hasHeldStorageError: true };
      }
      return {
        heldTransactions: heldTransactions.filter(
          (item): item is HeldTransaction => item !== null
        ),
        hasHeldStorageError: false,
      };
    } catch {
      return { heldTransactions: [], hasHeldStorageError: true };
    }
  }, [heldTransactionsSnapshot, taxRatePercent]);

  function updateHeldTransactions(
    update: (previous: HeldTransaction[]) => HeldTransaction[]
  ) {
    if (hasHeldStorageError) {
      setFeedback({
        type: "danger",
        message:
          "Antrean tertahan tidak dapat dibaca atau disimpan dari browser ini.",
      });
      return false;
    }

    try {
      window.localStorage.setItem(
        HELD_TRANSACTIONS_STORAGE_KEY,
        JSON.stringify(update(heldTransactions))
      );
      window.dispatchEvent(new Event(HELD_TRANSACTIONS_EVENT));
      return true;
    } catch (error) {
      console.error("Gagal menyimpan antrean tertahan:", error);
      setFeedback({
        type: "danger",
        message:
          "Antrean tertahan tidak dapat disimpan. Periksa ruang penyimpanan browser.",
      });
      return false;
    }
  }

  useEffect(() => {
    barcodeInputRef.current?.focus();
  }, []);

  // Keyboard shortcuts: F2 -> Barcode, F3 -> Search
  useEffect(() => {
    function handleGlobalKeyDown(event: KeyboardEvent) {
      if (event.key === "F2") {
        event.preventDefault();
        barcodeInputRef.current?.focus();
        barcodeInputRef.current?.select();
      } else if (event.key === "F3") {
        event.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
    }
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  async function fetchProducts(query: string) {
    setIsSearching(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      const response = await fetch(`/api/kasir/produk?${params.toString()}`);
      if (!response.ok) return;
      const payload = (await response.json()) as { items?: PosProductDTO[] };
      if (Array.isArray(payload.items)) {
        setProducts(payload.items);
      }
    } finally {
      setIsSearching(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchProducts(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const categoryPills = useMemo(() => {
    const names = new Set<string>();
    for (const c of categories) {
      names.add(c.name);
    }
    for (const p of products) {
      if (p.category_name) names.add(p.category_name);
    }
    return Array.from(names);
  }, [categories, products]);

  const filteredProducts = useMemo(() => {
    if (selectedCategory === "ALL") return products;
    return products.filter(
      (product) => product.category_name === selectedCategory
    );
  }, [products, selectedCategory]);

  const cartQtyByProductId = useMemo(() => {
    const map = new Map<number, number>();
    for (const item of cart) {
      map.set(item.product_id, item.quantity);
    }
    return map;
  }, [cart]);

  function addProductToCart(product: PosProductDTO) {
    setFeedback(null);

    if (product.stock <= 0) {
      setFeedback({
        type: "danger",
        message: `Stok produk "${product.name}" habis.`,
      });
      return;
    }

    setCart((prev) => {
      const existingIndex = prev.findIndex(
        (item) => item.product_id === product.id
      );

      if (existingIndex === -1) {
        const initialQty =
          product.stock < 1 ? roundQuantity(product.stock) : 1;
        return [
          ...prev,
          {
            product_id: product.id,
            code: product.code,
            name: product.name,
            unit: product.unit,
            price: product.price,
            stock: product.stock,
            quantity: initialQty,
            quantityText: String(initialQty),
          },
        ];
      }

      const current = prev[existingIndex];
      const nextQty = roundQuantity(current.quantity + 1);
      if (nextQty > product.stock) {
        setFeedback({
          type: "danger",
          message: `Stok tidak mencukupi. Stok tersedia: ${formatNumber(product.stock)}`,
        });
        return prev;
      }

      const updated = [...prev];
      updated[existingIndex] = {
        ...current,
        price: product.price,
        stock: product.stock,
        quantity: nextQty,
        quantityText: String(nextQty),
      };
      return updated;
    });
  }

  async function handleBarcodeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = barcodeInput.trim();
    if (!code || isScanningBarcode) return;

    setFeedback(null);
    setIsScanningBarcode(true);
    try {
      const params = new URLSearchParams({ q: code, exact: "1" });
      const response = await fetch(`/api/kasir/produk?${params.toString()}`);
      const payload = (await response.json()) as {
        product?: PosProductDTO;
        error?: string;
      };

      if (!response.ok || !payload.product) {
        setFeedback({
          type: "danger",
          message:
            payload.error ?? "Produk dengan kode tersebut tidak ditemukan.",
        });
        return;
      }

      addProductToCart(payload.product);
      setBarcodeInput("");
    } catch {
      setFeedback({
        type: "danger",
        message: "Gagal mencari kode produk. Silakan coba lagi.",
      });
    } finally {
      setIsScanningBarcode(false);
      barcodeInputRef.current?.focus();
    }
  }

  function handleQuantityInputChange(productId: number, rawText: string) {
    setFeedback(null);
    const normalizedText = rawText.replace(",", ".");
    const parsed = Number(normalizedText);

    setCart((prev) =>
      prev.map((item) => {
        if (item.product_id !== productId) return item;
        if (normalizedText === "" || normalizedText.endsWith(".")) {
          return { ...item, quantityText: rawText };
        }
        if (!Number.isFinite(parsed) || parsed <= 0) {
          setFeedback({
            type: "danger",
            message: "Kuantitas harus lebih dari 0.",
          });
          return { ...item, quantityText: rawText };
        }
        const nextQty = roundQuantity(parsed);
        if (nextQty > item.stock) {
          setFeedback({
            type: "danger",
            message: `Stok tidak mencukupi. Stok tersedia: ${formatNumber(item.stock)}`,
          });
          return item;
        }
        return { ...item, quantity: nextQty, quantityText: rawText };
      })
    );
  }

  function handleQuantityInputBlur(productId: number) {
    setCart((prev) =>
      prev.map((item) =>
        item.product_id === productId
          ? { ...item, quantityText: String(item.quantity) }
          : item
      )
    );
  }

  function updateCartQuantity(productId: number, rawNextQty: number) {
    setFeedback(null);
    if (!Number.isFinite(rawNextQty)) return;

    const nextQty = roundQuantity(rawNextQty);
    if (nextQty <= 0) {
      setFeedback({
        type: "danger",
        message: "Kuantitas harus lebih dari 0.",
      });
      return;
    }

    setCart((prev) =>
      prev.map((item) => {
        if (item.product_id !== productId) return item;
        if (nextQty > item.stock) {
          setFeedback({
            type: "danger",
            message: `Stok tidak mencukupi. Stok tersedia: ${formatNumber(item.stock)}`,
          });
          return item;
        }
        return {
          ...item,
          quantity: nextQty,
          quantityText: String(nextQty),
        };
      })
    );
  }

  function stepCartQuantity(productId: number, delta: number) {
    const target = cart.find((item) => item.product_id === productId);
    if (!target) return;
    const nextQty = roundQuantity(target.quantity + delta);
    if (nextQty <= 0) {
      removeCartItem(productId);
      return;
    }
    updateCartQuantity(productId, nextQty);
  }

  function removeCartItem(productId: number) {
    setFeedback(null);
    setCart((prev) => prev.filter((item) => item.product_id !== productId));
  }

  function resetTransactionState() {
    setCart([]);
    setDiscountInput("0");
    setPaymentInput("");
    setPaymentMethod("TUNAI");
    setRequestId(generateRequestId());
    setIsResetModalOpen(false);
  }

  function holdCurrentTransaction() {
    if (cart.length === 0 || isSubmitting) return;

    const held = createHeldTransaction(
      cart,
      discountInput,
      paymentMethod === "TUNAI"
        ? paymentInput
        : String(totals.grandtotal),
      paymentMethod,
      holdNote.trim(),
      taxRatePercent
    );
    if (!updateHeldTransactions((previous) => [held, ...previous])) return;
    setCart([]);
    setDiscountInput("0");
    setPaymentInput("");
    setPaymentMethod("TUNAI");
    setRequestId(generateRequestId());
    setHoldNote("");
    setIsHoldNoteOpen(false);
    setFeedback({
      type: "success",
      message: "Antrean berhasil ditahan di browser ini.",
    });
  }

  function resumeHeldTransaction(held: HeldTransaction) {
    const currentHold =
      cart.length > 0
        ? createHeldTransaction(
            cart,
            discountInput,
            paymentInput,
            paymentMethod,
            "Antrean aktif",
            taxRatePercent
          )
        : null;

    if (!updateHeldTransactions((previous) => {
      const remaining = previous.filter((item) => item.id !== held.id);
      return currentHold ? [currentHold, ...remaining] : remaining;
    })) {
      return;
    }
    setCart(held.cart);
    setDiscountInput(held.discountInput);
    setPaymentInput(held.paymentInput);
    setPaymentMethod(held.paymentMethod);
    setRequestId(generateRequestId());
    setIsHeldListOpen(false);
    setFeedback({
      type: "success",
      message: currentHold
        ? "Antrean dipulihkan dan keranjang aktif ikut ditahan."
        : "Antrean berhasil dipulihkan.",
    });
  }

  function deleteHeldTransaction(id: string) {
    updateHeldTransactions((previous) =>
      previous.filter((transaction) => transaction.id !== id)
    );
  }

  const discountValue = Number(discountInput);
  const parsedDiscount =
    Number.isFinite(discountValue) && discountValue >= 0
      ? roundCurrency(discountValue)
      : 0;
  const totals = calculateTransactionTotals({
    items: cart.map((item) => ({
      price: item.price,
      quantity: item.quantity,
    })),
    discount: parsedDiscount,
    taxRatePercent,
  });

  const parsedPayment = useMemo(() => {
    if (paymentMethod !== "TUNAI") return totals.grandtotal;
    if (paymentInput.trim() === "") return 0;
    const num = Number(paymentInput);
    if (!Number.isFinite(num) || num < 0) return 0;
    return roundCurrency(num);
  }, [paymentInput, paymentMethod, totals.grandtotal]);

  const isDiscountValid =
    Number.isFinite(Number(discountInput || "0")) &&
    Number(discountInput || "0") >= 0 &&
    Number(discountInput || "0") <= totals.subtotal;

  const isPaymentSufficient =
    cart.length > 0 && parsedPayment >= totals.grandtotal;
  const changeAmount = isPaymentSufficient
    ? roundCurrency(parsedPayment - totals.grandtotal)
    : 0;
  const shortfallAmount =
    cart.length > 0 && paymentInput !== "" && !isPaymentSufficient
      ? roundCurrency(totals.grandtotal - parsedPayment)
      : 0;

  const totalItemUnits = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );

  const canPay =
    cart.length > 0 &&
    isDiscountValid &&
    isPaymentSufficient &&
    !isSubmitting;

  async function handleCheckout(event?: FormEvent) {
    event?.preventDefault();
    if (!canPay) return;

    setFeedback(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/kasir/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((item) => ({
            product_id: item.product_id,
            quantity: item.quantity,
          })),
          discount: parsedDiscount,
          payment: parsedPayment,
          paymentMethod,
          request_id: requestId,
        }),
      });

      const payload = (await response.json()) as {
        data?: ReceiptDTO;
        message?: string;
        error?: string;
      };

      if (!response.ok || !payload.data) {
        setFeedback({
          type: "danger",
          message:
            payload.error ?? "Transaksi gagal diproses. Silakan coba lagi.",
        });
        setIsSubmitting(false);
        return;
      }

      setReceipt(payload.data);
      resetTransactionState();
      setFeedback({
        type: "success",
        message: `Transaksi Berhasil (${payload.data.invoice_number})`,
      });
      await fetchProducts(searchQuery);
    } catch {
      setFeedback({
        type: "danger",
        message: "Transaksi gagal diproses. Silakan coba lagi.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleNewTransaction() {
    setReceipt(null);
    setFeedback(null);
    setTimeout(() => {
      barcodeInputRef.current?.focus();
    }, 50);
  }

  return (
    <>
      <div className="kasir-workspace space-y-4">
        {/* Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">
              Kasir / Transaksi Baru
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              Scan barcode atau pilih produk dari katalog untuk menambahkan ke
              keranjang
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsHeldListOpen(true)}
              disabled={hasHeldStorageError}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 text-xs font-bold text-amber-800 transition hover:bg-amber-100 sm:text-sm"
            >
              <Archive className="h-4 w-4" />
              Antrean Tertahan ({heldTransactions.length})
            </button>
            <div className="hidden items-center gap-2 text-xs text-slate-500 xl:flex">
              <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium shadow-2xs">
                <kbd className="font-bold text-slate-700">F2</kbd> Scan Barcode
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium shadow-2xs">
                <kbd className="font-bold text-slate-700">F3</kbd> Cari Produk
              </span>
            </div>
          </div>
        </div>

        <AlertBanner
          type={hasHeldStorageError ? "danger" : feedback?.type ?? "success"}
          message={
            hasHeldStorageError
              ? "Antrean tertahan tidak dapat dibaca dari penyimpanan browser."
              : feedback?.message ?? null
          }
          onDismiss={() => setFeedback(null)}
        />

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          {/* AREA KIRI: KATALOG, SCAN BARCODE & PENCARIAN */}
          <div className="space-y-4 lg:col-span-7 xl:col-span-8">
            {/* Search & Barcode Header Card */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                {/* Barcode Form */}
                <form
                  onSubmit={handleBarcodeSubmit}
                  className="md:col-span-6"
                >
                  <label
                    htmlFor="barcodeInput"
                    className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-600"
                  >
                    <span>Scan Barcode / Kode SKU</span>
                    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">
                      F2 · Enter
                    </span>
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <ScanBarcode className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-emerald-600" />
                      <input
                        ref={barcodeInputRef}
                        id="barcodeInput"
                        type="text"
                        placeholder="Scan atau ketik kode..."
                        value={barcodeInput}
                        onChange={(e) => setBarcodeInput(e.target.value)}
                        disabled={isScanningBarcode || isSubmitting}
                        className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:outline-none disabled:opacity-60"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={
                        isScanningBarcode ||
                        isSubmitting ||
                        !barcodeInput.trim()
                      }
                      className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-xs transition-all duration-200 hover:bg-emerald-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isScanningBarcode ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        "Tambah"
                      )}
                    </button>
                  </div>
                </form>

                {/* Product Search */}
                <div className="md:col-span-6">
                  <label
                    htmlFor="productSearchInput"
                    className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-600"
                  >
                    <span>Cari Produk</span>
                    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">
                      F3
                    </span>
                  </label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      ref={searchInputRef}
                      id="productSearchInput"
                      type="text"
                      placeholder="Ketik nama atau kode produk..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void fetchProducts(searchQuery);
                        }
                      }}
                      className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-10 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        aria-label="Reset pencarian"
                        className="absolute top-1/2 right-2.5 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Category Filter Pills */}
              {categoryPills.length > 0 && (
                <div className="mt-4 flex items-center gap-2 overflow-x-auto border-t border-slate-100 pt-3.5 pb-0.5">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory("ALL")}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-[0.98] ${
                      selectedCategory === "ALL"
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                    }`}
                  >
                    Semua
                  </button>
                  {categoryPills.map((catName) => {
                    const isActive = selectedCategory === catName;
                    return (
                      <button
                        key={catName}
                        type="button"
                        onClick={() => setSelectedCategory(catName)}
                        className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-[0.98] ${
                          isActive
                            ? "bg-emerald-600 text-white shadow-xs"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                        }`}
                      >
                        {catName}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Product Grid */}
            {isSearching ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white py-16 shadow-xs">
                <Loader2 className="mb-2.5 h-7 w-7 animate-spin text-emerald-600" />
                <p className="text-sm font-medium text-slate-500">
                  Mencari produk...
                </p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white py-16 text-center shadow-xs">
                <div className="mb-3 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <Package className="h-7 w-7" />
                </div>
                <p className="text-sm font-semibold text-slate-700">
                  {searchQuery || selectedCategory !== "ALL"
                    ? "Produk tidak ditemukan."
                    : "Belum ada produk aktif yang tersedia."}
                </p>
                {(searchQuery || selectedCategory !== "ALL") && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedCategory("ALL");
                    }}
                    className="mt-3 inline-flex h-9 items-center rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Tampilkan semua produk
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
                {filteredProducts.map((product) => {
                  const isOutOfStock = product.stock <= 0;
                  const isLowStock =
                    !isOutOfStock && product.stock <= LOW_STOCK_THRESHOLD;
                  const qtyInCart = cartQtyByProductId.get(product.id) ?? 0;
                  const isInCart = qtyInCart > 0;

                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => addProductToCart(product)}
                      disabled={isOutOfStock || isSubmitting}
                      className={`group relative flex flex-col justify-between rounded-2xl border p-3 text-left transition-all duration-200 ${
                        isOutOfStock
                          ? "cursor-not-allowed border-slate-200/70 bg-slate-100/70 opacity-60"
                          : isInCart
                          ? "border-emerald-500 bg-emerald-50/30 shadow-sm ring-2 ring-emerald-500/15 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98]"
                          : "border-slate-200/80 bg-white shadow-xs hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md active:scale-[0.98]"
                      }`}
                    >
                      <ProductCardMedia
                        key={`${product.id}-${product.image_url ?? "none"}`}
                        product={product}
                        isOutOfStock={isOutOfStock}
                        isLowStock={isLowStock}
                        qtyInCart={qtyInCart}
                      />

                      {/* Middle: SKU, Category, Name */}
                      <div className="mt-3 px-1">
                        <div className="flex items-center gap-1.5">
                          <code className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold text-slate-600">
                            {product.code}
                          </code>
                          <span className="truncate text-[11px] font-medium text-slate-400">
                            {product.category_name}
                          </span>
                        </div>
                        <h3 className="mt-1.5 line-clamp-2 text-sm font-bold leading-snug text-slate-900 group-hover:text-emerald-800">
                          {product.name}
                        </h3>
                      </div>

                      {/* Bottom: Price */}
                      <div className="mt-3 flex items-baseline justify-between border-t border-slate-100 px-1 pt-2.5">
                        <div className="text-base font-extrabold text-emerald-700 tabular-nums">
                          {formatRupiah(product.price)}
                          <span className="ml-1 text-xs font-medium text-slate-400">
                            / {product.unit}
                          </span>
                        </div>
                        {!isOutOfStock && (
                          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                            <Plus className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* AREA KANAN: KERANJANG & CHECKOUT PANEL (STICKY) */}
          <div className="lg:sticky lg:top-20 lg:col-span-5 xl:col-span-4">
            <form
              onSubmit={handleCheckout}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
            >
              {/* Cart Header */}
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <ShoppingCart className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-sm font-bold tracking-tight text-slate-900">
                      Keranjang Belanja
                    </h2>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {cart.length} produk ({formatNumber(totalItemUnits)} qty)
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsHoldNoteOpen(true)}
                    disabled={
                      cart.length === 0 || isSubmitting || hasHeldStorageError
                    }
                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2 text-xs font-semibold text-amber-800 transition-all hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Archive className="h-3.5 w-3.5" />
                    <span>Tahan Antrean</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsResetModalOpen(true)}
                    disabled={cart.length === 0 || isSubmitting}
                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-rose-200 bg-rose-50/70 px-2.5 text-xs font-semibold text-rose-600 transition-all hover:bg-rose-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>

              {/* Cart Items */}
              <div className="space-y-4 p-5">
                {cart.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center">
                    <div className="mb-3 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-xs ring-1 ring-slate-200/70">
                      <ShoppingBasket className="h-7 w-7" />
                    </div>
                    <p className="text-sm font-bold text-slate-700">
                      Keranjang masih kosong
                    </p>
                    <p className="mt-1 max-w-[230px] text-xs text-slate-500">
                      Klik produk di sebelah kiri atau scan barcode untuk mulai
                      transaksi.
                    </p>
                  </div>
                ) : (
                  <div className="scrollbar-thin max-h-72 space-y-2.5 overflow-y-auto pr-1">
                    {cart.map((item) => {
                      const itemSubtotal = roundCurrency(
                        item.price * item.quantity
                      );
                      return (
                        <div
                          key={item.product_id}
                          className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 transition-colors hover:bg-slate-50"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="truncate text-sm font-bold text-slate-900">
                                {item.name}
                              </div>
                              <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                                {formatRupiah(item.price)} / {item.unit} &middot;
                                Stok: {formatNumber(item.stock)}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeCartItem(item.product_id)}
                              disabled={isSubmitting}
                              title="Hapus item"
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-2">
                            {/* Stepper */}
                            <div className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white p-0.5 shadow-2xs">
                              <button
                                type="button"
                                onClick={() =>
                                  stepCartQuantity(item.product_id, -1)
                                }
                                disabled={isSubmitting}
                                aria-label={`Kurangi ${item.name}`}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 active:scale-95 disabled:opacity-40"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <input
                                type="number"
                                step="any"
                                min="0.01"
                                max={item.stock}
                                aria-label={`Kuantitas ${item.name}`}
                                value={item.quantityText}
                                onChange={(e) =>
                                  handleQuantityInputChange(
                                    item.product_id,
                                    e.target.value
                                  )
                                }
                                onBlur={() =>
                                  handleQuantityInputBlur(item.product_id)
                                }
                                disabled={isSubmitting}
                                className="h-7 w-14 border-0 bg-transparent text-center text-xs font-bold text-slate-900 tabular-nums focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  stepCartQuantity(item.product_id, 1)
                                }
                                disabled={
                                  isSubmitting || item.quantity >= item.stock
                                }
                                aria-label={`Tambah ${item.name}`}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-emerald-50 hover:text-emerald-700 active:scale-95 disabled:opacity-40"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <div className="text-sm font-extrabold text-slate-950 tabular-nums">
                              {formatRupiah(itemSubtotal)}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Ringkasan Pembayaran */}
                <div className="space-y-2.5 border-t border-slate-100 pt-4 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Subtotal</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {formatRupiah(totals.subtotal)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <label
                      htmlFor="discountInput"
                      className="text-slate-500 whitespace-nowrap"
                    >
                      Diskon (Rp)
                    </label>
                    <input
                      id="discountInput"
                      type="number"
                      min={0}
                      step="any"
                      value={discountInput}
                      onChange={(e) => setDiscountInput(e.target.value)}
                      disabled={cart.length === 0 || isSubmitting}
                      className={`h-9 w-36 rounded-xl border px-3 text-right text-sm font-semibold tabular-nums transition-all focus:outline-none disabled:bg-slate-50 disabled:text-slate-400 ${
                        !isDiscountValid
                          ? "border-rose-400 bg-rose-50 text-rose-700 focus:ring-4 focus:ring-rose-500/10"
                          : "border-slate-200 bg-white text-slate-900 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                      }`}
                    />
                  </div>
                  {!isDiscountValid && (
                    <p className="text-right text-xs font-medium text-rose-600">
                      Diskon harus bernilai 0 sampai{" "}
                      {formatRupiah(totals.subtotal)}.
                    </p>
                  )}

                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">
                      Pajak ({taxRatePercent}%)
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {formatRupiah(totals.tax)}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between border-t border-slate-200/80 pt-3">
                    <span className="text-sm font-bold text-slate-900">
                      Grand Total
                    </span>
                    <span className="text-2xl font-extrabold tracking-tight text-emerald-700 tabular-nums">
                      {formatRupiah(totals.grandtotal)}
                    </span>
                  </div>
                </div>

                {/* Payment Method & Amount */}
                <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/90 p-4">
                  <fieldset>
                    <legend className="mb-2 text-xs font-bold tracking-wide text-slate-600 uppercase">
                      Metode Bayar
                    </legend>
                    <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-200/70 p-1">
                      {PAYMENT_METHOD_OPTIONS.map(({ value, label, Icon }) => (
                        <button
                          key={value}
                          type="button"
                          aria-pressed={paymentMethod === value}
                          disabled={isSubmitting}
                          onClick={() => {
                            setPaymentMethod(value);
                              setPaymentInput(
                                value === "TUNAI"
                                  ? ""
                                  : String(totals.grandtotal)
                              );
                            }}
                          className={`inline-flex min-h-10 items-center justify-center gap-1 rounded-xl px-1.5 text-[11px] font-bold transition sm:gap-1.5 sm:px-2 sm:text-xs ${
                            paymentMethod === value
                              ? "bg-white text-emerald-800 shadow-xs ring-1 ring-slate-200/70"
                              : "text-slate-600 hover:bg-white/60"
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          <span>{label}</span>
                        </button>
                      ))}
                    </div>
                  </fieldset>

                  <div>
                    <label
                      htmlFor="paymentInput"
                      className="mb-1.5 block text-xs font-bold tracking-wide text-slate-600 uppercase"
                    >
                      {paymentMethod === "TUNAI"
                        ? "Uang Diterima (Rp)"
                        : "Nominal Pembayaran (Rp)"}
                    </label>
                    <input
                      id="paymentInput"
                      type="number"
                      min={0}
                      step="any"
                      placeholder="0"
                      value={
                        paymentMethod === "TUNAI"
                          ? paymentInput
                          : String(totals.grandtotal)
                      }
                      onChange={(e) => setPaymentInput(e.target.value)}
                      readOnly={paymentMethod !== "TUNAI"}
                      disabled={cart.length === 0 || isSubmitting}
                      className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-right text-lg font-extrabold text-slate-950 tabular-nums transition-all focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:outline-none read-only:bg-slate-100 disabled:bg-slate-100 disabled:text-slate-400"
                    />
                  </div>

                  {paymentMethod === "TUNAI" ? (
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                      <button
                        type="button"
                        disabled={
                          cart.length === 0 ||
                          isSubmitting ||
                          totals.grandtotal <= 0
                        }
                        onClick={() =>
                          setPaymentInput(String(totals.grandtotal))
                        }
                        className="rounded-xl border border-emerald-200 bg-emerald-50 px-2 py-2 text-xs font-bold text-emerald-700 transition-all hover:bg-emerald-100 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        Uang Pas
                      </button>
                      {QUICK_CASH_AMOUNTS.map((amount) => (
                        <button
                          key={amount}
                          type="button"
                          disabled={cart.length === 0 || isSubmitting}
                          onClick={() => setPaymentInput(String(amount))}
                          className="rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs font-semibold text-slate-700 tabular-nums transition-all hover:border-slate-300 hover:bg-slate-100 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          {formatRupiah(amount)}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 rounded-xl border border-emerald-200/80 bg-white p-3">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                        {paymentMethod === "QRIS" ? (
                          <QrCode className="h-7 w-7" />
                        ) : (
                          <CreditCard className="h-6 w-6" />
                        )}
                      </span>
                      <div>
                        <p className="text-xs font-bold text-slate-800">
                          {paymentMethod === "QRIS"
                            ? "QRIS · QR placeholder"
                            : "Pembayaran debit / transfer"}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                          Nominal disamakan dengan total transaksi. QR ini
                          pratinjau; konfirmasi pembayaran melalui kanal toko.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Change / Shortfall Indicator */}
                  <div
                    className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm ${
                      cart.length > 0 &&
                      paymentInput !== "" &&
                      !isPaymentSufficient
                        ? "border border-rose-200 bg-rose-50 text-rose-700"
                        : isPaymentSufficient
                        ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "bg-white text-slate-600 ring-1 ring-slate-200/70"
                    }`}
                  >
                    <span className="font-semibold">
                      {cart.length > 0 &&
                      paymentInput !== "" &&
                      !isPaymentSufficient
                        ? "Kurang Bayar"
                        : "Kembalian"}
                    </span>
                    <span className="text-base font-extrabold tabular-nums">
                      {cart.length > 0 &&
                      paymentInput !== "" &&
                      !isPaymentSufficient
                        ? formatRupiah(shortfallAmount)
                        : formatRupiah(changeAmount)}
                    </span>
                  </div>

                  {cart.length > 0 &&
                    paymentInput !== "" &&
                    !isPaymentSufficient && (
                      <div className="flex items-center gap-1.5 text-xs font-medium text-rose-600">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>Pembayaran belum mencukupi grand total.</span>
                      </div>
                    )}
                </div>

                {/* PAY CTA */}
                <button
                  type="submit"
                  disabled={!canPay}
                  className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-base font-extrabold tracking-wide text-white shadow-sm transition-all duration-200 hover:bg-emerald-700 hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      <span>Memproses...</span>
                    </>
                  ) : (
                    <>
                      <CreditCard className="h-5 w-5" />
                      <span>BAYAR</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={isResetModalOpen}
        title="Reset Keranjang"
        message="Yakin ingin mengosongkan keranjang?"
        confirmLabel="Ya, Kosongkan"
        confirmVariant="danger"
        onConfirm={resetTransactionState}
        onClose={() => setIsResetModalOpen(false)}
      />

      {isHoldNoteOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="hold-transaction-title"
            className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="hold-transaction-title"
                  className="text-lg font-extrabold text-slate-950"
                >
                  Tahan antrean transaksi
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Simpan keranjang ini di browser untuk melayani pembeli
                  berikutnya.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsHoldNoteOpen(false)}
                aria-label="Tutup form tahan antrean"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <label
              htmlFor="holdNote"
              className="mt-5 block text-xs font-bold text-slate-700"
            >
              Catatan / nama pelanggan <span className="font-medium text-slate-400">(opsional)</span>
            </label>
            <input
              id="holdNote"
              type="text"
              maxLength={80}
              value={holdNote}
              onChange={(event) => setHoldNote(event.target.value)}
              placeholder="Contoh: Pesanan Bu Rina"
              className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsHoldNoteOpen(false)}
                className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={hasHeldStorageError || cart.length === 0}
                onClick={holdCurrentTransaction}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-amber-600 px-4 text-sm font-bold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Archive className="h-4 w-4" />
                Simpan Antrean
              </button>
            </div>
          </section>
        </div>
      )}

      {isHeldListOpen && (
        <div
          className="fixed inset-0 z-[60] flex justify-end bg-slate-950/50 backdrop-blur-xs"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsHeldListOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="held-queue-title"
            className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
                <h2
                  id="held-queue-title"
                  className="text-lg font-extrabold text-slate-950"
                >
                  Antrean Tertahan ({heldTransactions.length})
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Tersimpan hanya di browser ini.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsHeldListOpen(false)}
                aria-label="Tutup antrean tertahan"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="scrollbar-thin flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
              {hasHeldStorageError ? (
                <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 px-5 text-center">
                  <p className="text-sm font-bold text-rose-800">
                    Antrean tidak dapat dibaca
                  </p>
                  <p className="mt-1 max-w-xs text-xs leading-relaxed text-rose-700">
                    Data antrean browser tidak valid atau penyimpanan tidak
                    tersedia. Periksa penyimpanan sebelum melanjutkan.
                  </p>
                </div>
              ) : heldTransactions.length === 0 ? (
                <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm">
                    <Archive className="h-6 w-6" />
                  </span>
                  <p className="mt-3 text-sm font-bold text-slate-700">
                    Belum ada antrean tertahan
                  </p>
                  <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
                    Gunakan tombol Tahan Antrean pada keranjang untuk menyimpan
                    transaksi sementara.
                  </p>
                </div>
              ) : (
                heldTransactions.map((held) => {
                  const totalQuantity = held.cart.reduce(
                    (sum, item) => sum + item.quantity,
                    0
                  );
                  const requestedDiscount = Number(
                    held.discountInput
                  );
                  const heldTotals = calculateTransactionTotals({
                    items: held.cart.map((item) => ({
                      price: item.price,
                      quantity: item.quantity,
                    })),
                    discount:
                      Number.isFinite(requestedDiscount) &&
                      requestedDiscount >= 0
                        ? requestedDiscount
                        : 0,
                    taxRatePercent: held.taxRatePercent,
                  });
                  return (
                    <article
                      key={held.id}
                      className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-bold text-slate-900">
                            {held.note || "Tanpa catatan"}
                          </p>
                          <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
                            <UserRound className="h-3 w-3" />
                            {formatDateTime(held.heldAt)}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">
                          {held.cart.length} produk
                        </span>
                      </div>
                      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                        <span className="text-slate-500">
                          {formatNumber(totalQuantity)} item ·{" "}
                          {formatPaymentMethod(held.paymentMethod)}
                          {" · "}Pajak {formatRupiah(heldTotals.tax)}
                        </span>
                        <span className="font-extrabold text-slate-900 tabular-nums">
                          {formatRupiah(heldTotals.grandtotal)}
                        </span>
                      </div>
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => resumeHeldTransaction(held)}
                          className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 text-xs font-bold text-white transition hover:bg-emerald-800"
                        >
                          <Play className="h-3.5 w-3.5" />
                          Pulihkan
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteHeldTransaction(held.id)}
                          aria-label={`Hapus antrean ${held.note || "tanpa catatan"}`}
                          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Hapus
                        </button>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        </div>
      )}

      <ReceiptModal
        receipt={receipt}
        onNewTransaction={handleNewTransaction}
      />
    </>
  );
}
