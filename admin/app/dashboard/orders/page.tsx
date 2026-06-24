// orders/page.tsx
"use client";

import {useEffect, useState} from "react";
import {
    approveProposal,
    createInspection,
    generateProposals,
    getOrders,
    getOrdersSummary,
    getProposals,
    rejectProposal,
    resetProposal,
    updateProposal
} from "@/lib/api";
import {getDefaultPageSize} from "@/lib/utils";
import {OrderProposal} from "@/lib/types";
import {ChevronLeft, ChevronRight, Loader2, Package, RefreshCw, Zap,} from "lucide-react";

// --- 주문현황 탭 상수 ------------------------------------------------------------------------------------─
const STATUS_TABS = ["전체", "발주완료", "입고중", "입고완료", "반품"] as const;

const STATUS_COLOR: Record<string, string> = {
    발주완료: "text-blue-600 bg-blue-50",
    입고중:   "text-yellow-600 bg-yellow-50",
    입고완료: "text-green-600 bg-green-50",
    반품:     "text-red-500 bg-red-50",
};

const PROPOSAL_STATUS_COLOR: Record<string, string> = {
    PENDING:  "text-yellow-600 bg-yellow-50",
    APPROVED: "text-green-600 bg-green-50",
    REJECTED: "text-red-500 bg-red-50",
};
const PROPOSAL_STATUS_LABEL: Record<string, string> = {
    PENDING: "대기", APPROVED: "승인", REJECTED: "거절",
};

// --- 주문현황 탭 ---
function OrdersTab() {
    const [orders, setOrders]         = useState<OrderProposal[]>([]);
    const [tab, setTab]               = useState<string>("전체");
    const [loading, setLoading]       = useState(false);
    const [page, setPage]             = useState(1);
    const [pageSize, setPageSize]     = useState(getDefaultPageSize);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal]           = useState(0);
    const [isReadonly, setIsReadonly] = useState(false);
    const [summaryCounts, setSummaryCounts] = useState<Record<string, number>>({});
    const [categoryFilter, setCategoryFilter] = useState<string>("");
    const [categories, setCategories] = useState<string[]>([]);

    // 전체 상태별 카운트 (필터 무관하게 항상 전체 집계)
    useEffect(() => {
        getOrdersSummary().then((res) => {
            setSummaryCounts({
                전체:   res.data["total"]   ?? 0,
                발주완료: res.data["발주완료"] ?? 0,
                입고중:   res.data["입고중"]   ?? 0,
                입고완료: res.data["입고완료"] ?? 0,
                반품:     res.data["반품"]     ?? 0,
            });
            setCategories(res.data.categories ?? []);
        }).catch(() => {});
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const statusMap: Record<string, string | undefined> = {
                전체: undefined, 발주완료: "발주완료", 입고중: "입고중", 입고완료: "입고완료", 반품: "반품",
            };
            const res = await getOrders({ status: statusMap[tab], page, page_size: pageSize, category: categoryFilter || undefined });
            setOrders(res.data.items ?? []);
            setTotalPages(res.data.total_pages ?? 1);
            setTotal(res.data.total ?? 0);
        } catch (e: any) {
            if (e?.response?.status !== 401 && e?.response?.status !== 403) {
                setOrders([]);
                setTotalPages(1);
                setTotal(0);
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        setIsReadonly(localStorage.getItem("user_role") === "readonly");
        setPage(1);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tab, categoryFilter]);

    useEffect(() => {
        fetchData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tab, page, pageSize, categoryFilter]);

    const ORDER_STATUS_TABS = ["전체", "발주완료", "입고중", "입고완료", "반품"] as const;
    const STATUS_COLOR: Record<string, string> = {
        발주완료: "text-blue-600 bg-blue-50",
        입고중:   "text-yellow-600 bg-yellow-50",
        입고완료: "text-green-600 bg-green-50",
        반품:     "text-red-500 bg-red-50",
    };

    return (
        <div className="space-y-6">
            {/* 상태 카드 */}
            <div className="grid grid-cols-5 gap-4">
                {(["전체", "발주완료", "입고중", "입고완료", "반품"] as const).map((s) => (
                    <button
                        key={s}
                        onClick={() => { setTab(s); setPage(1); }}
                        className={`bg-white rounded-xl border border-gray-100 p-4 shadow-sm text-left transition hover:border-blue-200 ${tab === s ? "border-blue-400 ring-1 ring-blue-400" : ""}`}
                    >
                        <p className="text-xs text-gray-400 mb-1">{s}</p>
                        <p className="text-2xl font-bold text-gray-800">{summaryCounts[s] ?? "-"}</p>
                    </button>
                ))}
            </div>

            {/* 탭 필터 */}
            <div className="flex gap-2 flex-wrap items-center">
                {ORDER_STATUS_TABS.map((t) => (
                    <button
                        key={t}
                        onClick={() => { setTab(t); setPage(1); }}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                            tab === t ? "bg-blue-600 text-white" : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
                        }`}
                    >
                        {t}
                    </button>
                ))}
                {categories.length > 0 && (
                    <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none"
                    >
                        <option value="">전체 카테고리</option>
                        {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                )}
                <span className="flex items-center text-xs text-gray-400 ml-2">총 {total}건</span>
                <select
                    value={pageSize}
                    onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                    className="border border-gray-200 rounded-lg px-2 py-1 text-xs focus:outline-none"
                >
                    {[10, 25, 50, 100].map((n) => (
                        <option key={n} value={n}>{n}건</option>
                    ))}
                </select>
                <button onClick={fetchData} disabled={loading} className="ml-auto p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50">
                    <RefreshCw size={15} className={`text-gray-500 ${loading ? "animate-spin" : ""}`} />
                </button>
            </div>

            {/* 페이지네이션 (상단) */}
            {totalPages > 1 && (
                <div className="flex items-center gap-1">
                    <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1 || loading} className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40">
                        <ChevronLeft size={14} />
                    </button>
                    {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => i + 1).map((p) => (
                        <button key={p} onClick={() => setPage(p)}
                                className={`min-w-[30px] h-[30px] rounded-lg text-xs font-medium transition ${page === p ? "bg-blue-600 text-white" : "border border-gray-200 text-gray-600 hover:bg-gray-50"}`}
                        >{p}</button>
                    ))}
                    <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages || loading} className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40">
                        <ChevronRight size={14} />
                    </button>
                </div>
            )}

            {/* 테이블 */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                    <tr className="bg-gray-50 text-gray-500 text-xs">
                        <th className="px-6 py-3 text-left">상품코드</th>
                        <th className="px-6 py-3 text-left">상품명</th>
                        <th className="px-6 py-3 text-left">카테고리</th>
                        <th className="px-6 py-3 text-right">발주수량</th>
                        <th className="px-6 py-3 text-right">단가</th>
                        <th className="px-6 py-3 text-left">생성일시</th>
                        <th className="px-6 py-3 text-center">상태</th>
                    </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                    {loading ? (
                        <tr><td colSpan={7} className="px-6 py-12 text-center"><Loader2 size={24} className="animate-spin text-blue-500 mx-auto" /></td></tr>
                    ) : orders.length === 0 ? (
                        <tr><td colSpan={7} className="px-6 py-12 text-center text-gray-400"><Package size={32} className="mx-auto mb-2 text-gray-300" />데이터가 없습니다</td></tr>
                    ) : orders.map((order) => (
                        <tr key={order.id} className="hover:bg-gray-50 transition">
                            <td className="px-6 py-3 font-mono text-gray-600 text-xs">{order.product_code}</td>
                            <td className="px-6 py-3 text-gray-700">{order.product_name ?? "—"}</td>
                            <td className="px-6 py-3 text-gray-500 text-xs">{order.category ?? "—"}</td>
                            <td className="px-6 py-3 text-right font-medium text-gray-700">{(order.proposed_qty ?? 0).toLocaleString()}</td>
                            <td className="px-6 py-3 text-right text-gray-600">
                                {order.unit_price > 0 ? `${order.unit_price.toLocaleString()}원` : "—"}
                            </td>
                            <td className="px-6 py-3 text-gray-500 text-xs">{order.created_at?.slice(0, 16) ?? "—"}</td>
                            <td className="px-6 py-3 text-center">
                                <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_COLOR[order.status] ?? "bg-gray-100 text-gray-500"}`}>
                                    {order.status}
                                </span>
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>

            {/* 페이지네이션 (하단) */}
            {totalPages > 1 && !loading && orders.length > 0 && (
                <div className="flex items-center justify-end gap-1">
                    <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40"><ChevronLeft size={14} /></button>
                    <span className="px-3 text-sm text-gray-600">{page} / {totalPages}</span>
                    <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40"><ChevronRight size={14} /></button>
                </div>
            )}
        </div>
    );
}

// --- 발주관리 탭 ---
function ProposalsTab() {
    const [proposals, setProposals]   = useState<OrderProposal[]>([]);
    const [total, setTotal]           = useState(0);
    const [page, setPage]             = useState(1);
    const [pageSize]                  = useState(getDefaultPageSize);
    const [statusFilter, setFilter]   = useState<string>("all");
    const [loading, setLoading]       = useState(false);
    const [generating, setGenerating] = useState(false);
    const [msg, setMsg]               = useState("");
    const [editId, setEditId]         = useState<number | null>(null);
    const [editQty, setEditQty]       = useState<string>("");
    const [editPrice, setEditPrice]   = useState<string>("");
    const [isReadonly, setIsReadonly] = useState(false);
    const [severityOverride, setSeverityOverride] = useState("");

    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    const fetchProposals = async (p = page) => {
        setLoading(true);
        try {
            const status = statusFilter === "all" ? undefined : statusFilter;
            const res = await getProposals(status, pageSize, p);
            setProposals(res.data.items ?? []);
            setTotal(res.data.total ?? 0);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const role = localStorage.getItem("user_role") ?? "";
        setIsReadonly(role === "readonly");
        if (role !== "readonly") fetchProposals(1);
    }, [statusFilter]);

    useEffect(() => {
        if (!isReadonly) fetchProposals(page);
    }, [page]);

    const flash = (text: string) => {
        setMsg(text);
        setTimeout(() => setMsg(""), 4000);
    };

    const handleGenerate = async () => {
        setGenerating(true);
        try {
            const res = await generateProposals(severityOverride || undefined);
            flash(res.data.message ?? `${res.data.created ?? 0}건 생성 완료`);
            setPage(1);
            fetchProposals(1);
        } catch (e: any) {
            flash(e?.response?.data?.detail ?? "생성 실패");
        } finally {
            setGenerating(false);
        }
    };

    const handleApprove = async (id: number) => {
        await approveProposal(id);
        fetchProposals(page);
    };

    const handleReject = async (id: number) => {
        await rejectProposal(id);
        fetchProposals(page);
    };

    const handleReset = async (id: number) => {
        await resetProposal(id);
        fetchProposals(page);
    };

    const startEdit = (p: OrderProposal) => {
        setEditId(p.id);
        setEditQty(String(p.proposed_qty));
        setEditPrice(String(p.unit_price > 0 ? p.unit_price : ""));
    };

    const saveEdit = async (id: number) => {
        await updateProposal(id, {
            proposed_qty: editQty  ? parseInt(editQty, 10)    : undefined,
            unit_price:   editPrice ? parseFloat(editPrice)   : undefined,
        });
        setEditId(null);
        fetchProposals(page);
    };

    if (isReadonly) return (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
            <p className="text-sm">발주제안 관리는 관리자 이상 권한이 필요합니다.</p>
        </div>
    );

    return (
        <div className="space-y-4">
            {/* 헤더 */}
            <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                    <select
                        value={severityOverride}
                        onChange={(e) => setSeverityOverride(e.target.value)}
                        className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none"
                    >
                        <option value="">설정값 사용</option>
                        <option value="LOW">낮음 이상</option>
                        <option value="MEDIUM">보통 이상</option>
                        <option value="HIGH">높음 이상</option>
                        <option value="CRITICAL">긴급만</option>
                    </select>
                    <button
                        onClick={handleGenerate}
                        disabled={generating}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition"
                    >
                        {generating ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
                        발주 제안 생성
                    </button>
                </div>

                {/* 상태 필터 */}
                <div className="flex gap-1">
                    {(["all", "PENDING", "APPROVED", "REJECTED"] as const).map((s) => (
                        <button
                            key={s}
                            onClick={() => { setFilter(s); setPage(1); }}
                            className={`px-3 py-1.5 rounded-lg text-sm transition ${
                                statusFilter === s
                                    ? "bg-gray-800 text-white"
                                    : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
                            }`}
                        >
                            {{ all: "전체", PENDING: "대기", APPROVED: "승인", REJECTED: "거절" }[s]}
                        </button>
                    ))}
                </div>

                <span className="text-xs text-gray-400 ml-auto">총 {total}건</span>
                <button
                    onClick={() => fetchProposals(page)}
                    disabled={loading}
                    className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50"
                >
                    <RefreshCw size={15} className={`text-gray-500 ${loading ? "animate-spin" : ""}`} />
                </button>
            </div>

            {msg && (
                <div className="px-4 py-2 rounded-lg bg-blue-50 text-blue-700 text-sm">{msg}</div>
            )}

            {/* 테이블 */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                    <tr className="bg-gray-50 text-gray-500 text-xs">
                        <th className="px-4 py-3 text-left whitespace-nowrap">상품코드</th>
                        <th className="px-4 py-3 text-left whitespace-nowrap">상품명</th>
                        <th className="px-4 py-3 text-left whitespace-nowrap">카테고리</th>
                        <th className="px-4 py-3 text-right whitespace-nowrap">발주수량</th>
                        <th className="px-4 py-3 text-right whitespace-nowrap">단가</th>
                        <th className="px-4 py-3 text-right whitespace-nowrap">총액</th>
                        <th className="px-4 py-3 text-left whitespace-nowrap">사유</th>
                        <th className="px-4 py-3 text-left whitespace-nowrap">상태</th>
                        <th className="px-4 py-3 text-left whitespace-nowrap">생성일시</th>
                        <th className="px-4 py-3 text-center whitespace-nowrap">액션</th>
                    </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                    {loading ? (
                        <tr><td colSpan={10} className="py-12 text-center">
                            <Loader2 size={24} className="animate-spin text-blue-500 mx-auto" />
                        </td></tr>
                    ) : proposals.length === 0 ? (
                        <tr><td colSpan={10} className="py-12 text-center text-gray-400">
                            <Package size={32} className="mx-auto mb-2 text-gray-300" />
                            발주 제안이 없습니다
                        </td></tr>
                    ) : proposals.map((p) => (
                        <tr key={p.id} className="hover:bg-gray-50 transition">
                            <td className="px-4 py-3 font-mono text-gray-600 text-xs">{p.product_code}</td>
                            <td className="px-4 py-3 text-gray-700 max-w-[140px] truncate">{p.product_name ?? "-"}</td>
                            <td className="px-4 py-3 text-gray-500 text-xs">{p.category ?? "-"}</td>

                            {/* 수량 인라인 수정 */}
                            <td className="px-4 py-3 text-right">
                                {editId === p.id ? (
                                    <input
                                        type="number" value={editQty}
                                        onChange={(e) => setEditQty(e.target.value)}
                                        className="w-20 text-right border border-blue-300 rounded px-1 py-0.5 text-sm"
                                    />
                                ) : (
                                    <span className="font-medium text-gray-700">{p.proposed_qty.toLocaleString()}</span>
                                )}
                            </td>

                            {/* 단가 인라인 수정 */}
                            <td className="px-4 py-3 text-right">
                                {editId === p.id ? (
                                    <input
                                        type="text"
                                        value={Number(editPrice.replace(/,/g, "") || 0).toLocaleString("ko-KR")}
                                        onChange={(e) => setEditPrice(e.target.value.replace(/,/g, ""))}
                                        className="w-28 text-right border border-blue-300 rounded px-1 py-0.5 text-sm"
                                    />
                                ) : (
                                    <span className="text-gray-600 whitespace-nowrap">
                                        {p.unit_price > 0 ? `${p.unit_price.toLocaleString()}원` : <span className="text-gray-300">-</span>}
                                    </span>
                                )}
                            </td>

                            {/* 총액 */}
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                                {p.unit_price > 0
                                    ? <span
                                        className="text-gray-700 font-medium">{(p.proposed_qty * p.unit_price).toLocaleString("ko-KR")}원</span>
                                    : <span className="text-gray-300">-</span>
                                }
                            </td>

                            {/* 사유 — 짧게 */}
                            <td className="px-4 py-3 text-gray-400 text-xs max-w-[180px]">
                                <span className="truncate block" title={p.reason ?? ""}>{p.reason ?? "-"}</span>
                            </td>

                            <td className="px-4 py-3 whitespace-nowrap">
                                {p.status === "PENDING" ? (
                                    <div className="flex flex-col gap-1">
                                        <span
                                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                                            ⏳ 대기
                                        </span>
                                        <span
                                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${
                                            (p as any).required_role === "SUPERADMIN"
                                                ? "bg-purple-50 text-purple-700 border border-purple-200"
                                                : (p as any).required_role === "SYSTEM"
                                                    ? "bg-blue-50 text-blue-600 border border-blue-200"
                                                    : "bg-gray-50 text-gray-600 border border-gray-200"
                                        }`}>
                                            {(p as any).required_role === "SUPERADMIN" && "👑 "}
                                            {(p as any).required_role === "SYSTEM" && "⚡ "}
                                            {(p as any).required_role === "ADMIN" && "✅ "}
                                            {({
                                                "SYSTEM": "자동처리",
                                                "ADMIN": "관리자 결재",
                                                "SUPERADMIN": "최고관리자 결재"
                                            } as Record<string, string>)[(p as any).required_role] ?? "관리자 결재"}
                                        </span>
                                    </div>
                                ) : p.status === "APPROVED" ? (
                                    <span
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-50 text-green-700 border border-green-200">
                                        ✅ 승인
                                    </span>
                                ) : (
                                    <span
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-600 border border-red-200">
                                        ❌ 거절
                                    </span>
                                )}
                            </td>

                            <td className="px-4 py-3 text-gray-400 text-xs whitespace-nowrap">
                                {p.created_at?.slice(0, 16) ?? "-"}
                            </td>

                            {/* 액션 */}
                            <td className="px-4 py-3">
                                <div className="flex items-center gap-1 justify-center">
                                    {p.status === "PENDING" && editId !== p.id && (
                                        <>
                                            <button
                                                onClick={() => handleApprove(p.id)}
                                                className="px-2 py-1 rounded text-xs bg-green-50 text-green-700 hover:bg-green-100 transition font-medium"
                                            >승인</button>
                                            <button
                                                onClick={() => handleReject(p.id)}
                                                className="px-2 py-1 rounded text-xs bg-red-50 text-red-600 hover:bg-red-100 transition font-medium"
                                            >거절</button>
                                            <button
                                                onClick={() => startEdit(p)}
                                                className="px-2 py-1 rounded text-xs bg-gray-50 text-gray-600 hover:bg-gray-100 transition"
                                            >수정</button>
                                        </>
                                    )}
                                    {editId === p.id && (
                                        <>
                                            <button
                                                onClick={() => saveEdit(p.id)}
                                                className="px-2 py-1 rounded text-xs bg-blue-600 text-white hover:bg-blue-700 transition font-medium"
                                            >저장</button>
                                            <button
                                                onClick={() => setEditId(null)}
                                                className="px-2 py-1 rounded text-xs bg-gray-100 text-gray-600 hover:bg-gray-200 transition"
                                            >취소</button>
                                        </>
                                    )}
                                    {/* 승인/거절 → 되돌리기 */}
                                    {p.status === "APPROVED" && (
                                        <button
                                            onClick={async () => {
                                                try {
                                                    await createInspection(p.id);
                                                    alert("입고 검수가 등록되었습니다. 공급업체 탭에서 확인하세요.");
                                                } catch (e: any) {
                                                    alert(e?.response?.data?.detail ?? "검수 등록 실패");
                                                }
                                            }}
                                            className="px-2 py-1 rounded text-xs bg-blue-50 text-blue-600 hover:bg-blue-100 transition font-medium"
                                        >
                                            검수 등록
                                        </button>
                                    )}
                                </div>
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>

            {/* 페이징 */}
            {totalPages > 1 && (
                <div className="flex items-center justify-end gap-1">
                    <button
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1 || loading}
                        className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40"
                    >
                        <ChevronLeft size={14} />
                    </button>
                    <span className="px-3 text-sm text-gray-600">{page} / {totalPages}</span>
                    <button
                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                        disabled={page === totalPages || loading}
                        className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40"
                    >
                        <ChevronRight size={14} />
                    </button>
                </div>
            )}
        </div>
    );
}

// --- 메인 페이지 ---
export default function OrdersPage() {
    const [mainTab, setMainTab] = useState<"orders" | "proposals">("orders");

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800">주문 관리</h2>
                    <p className="text-gray-400 text-sm mt-1">발주·입고 현황 및 자동 발주 관리</p>
                </div>
            </div>

            {/* 메인 탭 */}
            <div className="flex gap-2 border-b border-gray-100 pb-0">
                {([
                    { key: "orders",    label: "주문현황" },
                    { key: "proposals", label: "발주관리" },
                ] as const).map(({ key, label }) => (
                    <button
                        key={key}
                        onClick={() => setMainTab(key)}
                        className={`px-5 py-2.5 text-sm font-medium border-b-2 transition -mb-px ${
                            mainTab === key
                                ? "border-blue-600 text-blue-600"
                                : "border-transparent text-gray-500 hover:text-gray-700"
                        }`}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {mainTab === "orders" ? <OrdersTab /> : <ProposalsTab />}
        </div>
    );
}
