/**
 * Modal de bienvenida para la novedad v1.0.1 ("Mascotas").
 * Aparece una única vez a los usuarios que ya habían completado el onboarding
 * en v1.0.0 al actualizar a v1.0.1, preguntándoles si tienen mascotas y cuánto
 * presupuestan al mes (con soporte completo de subcategorías).
 */
import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Layers,
  PawPrint,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { FormattedNumberInput } from '../../components/ui/FormattedNumberInput';
import { useWallet } from '../../context/WalletContext';
import { onboardingApi, type OnboardingSubcategoryItem } from '../../services/api';
import { formatMoney, monthLabel } from '../../utils/format';

interface DraftPetSubcategory {
  id: string;
  name: string;
  unitAmount: string;
  frequencyMonth: string;
}

const PET_TEMPLATES = ['Comida', 'Juguetes', 'Salud / Veterinario', 'Vacunas', 'Baño / Aseo'];

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

const num = (v: string): number => {
  const parsed = Number(v);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
};

const freqInt = (v: string): number => {
  const parsed = Math.floor(Number(v));
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
};

export function PetsUpdateModal() {
  const { month, refreshAll, notify } = useWallet();

  const [hasPets, setHasPets] = useState<boolean | null>(null);
  const [budgetAmount, setBudgetAmount] = useState('');
  const [subcategories, setSubcategories] = useState<DraftPetSubcategory[]>([]);
  const [recordExpense, setRecordExpense] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasSubs = subcategories.length > 0;
  const subsTotal = subcategories.reduce(
    (sum, s) => sum + num(s.unitAmount) * freqInt(s.frequencyMonth),
    0,
  );
  const effectiveMonthlyTotal = hasSubs ? subsTotal : num(budgetAmount);

  function addSubcategory(defaultName = '') {
    setError(null);
    setSubcategories((prev) => [
      ...prev,
      { id: uid(), name: defaultName, unitAmount: '', frequencyMonth: '1' },
    ]);
  }

  function updateSubcategory(id: string, patch: Partial<DraftPetSubcategory>) {
    setSubcategories((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  }

  function removeSubcategory(id: string) {
    setSubcategories((prev) => prev.filter((item) => item.id !== id));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (hasPets === null) {
      setError('Selecciona si tienes mascotas o no para continuar.');
      return;
    }

    let formattedSubs: OnboardingSubcategoryItem[] = [];
    if (hasPets) {
      if (hasSubs) {
        for (const sub of subcategories) {
          if (!sub.name.trim() || num(sub.unitAmount) <= 0 || freqInt(sub.frequencyMonth) < 1) {
            setError(
              'Completa el nombre, valor en COP y veces al mes de cada subcategoría (o elimínala).',
            );
            return;
          }
        }
        formattedSubs = subcategories.map((s) => ({
          name: s.name.trim(),
          unitAmount: num(s.unitAmount),
          frequencyMonth: freqInt(s.frequencyMonth),
        }));
      } else if (num(budgetAmount) <= 0) {
        setError('Ingresa tu presupuesto mensual para mascotas o desglósalo en subcategorías.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await onboardingApi.submitPets({
        hasPets,
        month,
        budgetAmount: hasPets && !hasSubs ? num(budgetAmount) : 0,
        subcategories: formattedSubs,
        recordExpense: hasPets ? recordExpense : false,
      });
      await refreshAll();

      if (hasPets) {
        notify(
          '¡Presupuesto de Mascotas configurado!',
          `Agregamos ${formatMoney(res.totalBudget)}/mes en Mascotas para ${monthLabel(month)}.`,
          'success',
        );
      } else {
        notify(
          'MyWallet actualizado a v1.0.1',
          'Si algún día adoptas una mascota, la categoría ya está disponible en Presupuestos.',
          'info',
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar tu configuración.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Novedad v1.0.1: Presupuesto de Mascotas"
    >
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        {/* Encabezado */}
        <div className="border-b border-slate-100 bg-gradient-to-r from-amber-50/90 to-white px-6 py-5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold text-amber-800">
              <Sparkles size={12} />
              Novedad en MyWallet v1.0.1
            </span>
          </div>
          <div className="mt-3 flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-sm">
              <PawPrint size={22} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">¿Tienes mascotas?</h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Ahora puedes organizar los gastos de tus mascotas con su propio presupuesto mensual y
                subcategorías (comida, juguetes, salud, vacunas y más). Tus datos existentes siguen
                intactos.
              </p>
            </div>
          </div>
        </div>

        {/* Cuerpo */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                <AlertTriangle size={15} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Selector Sí / No */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setHasPets(false);
                  setError(null);
                }}
                className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition ${
                  hasPets === false
                    ? 'border-slate-800 bg-slate-100 text-slate-900 ring-2 ring-slate-200'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <CheckCircle2
                  size={19}
                  className={hasPets === false ? 'text-slate-800' : 'text-slate-300'}
                />
                <div>
                  <span className="block text-sm font-bold">No tengo mascotas</span>
                  <span className="text-[11px] text-slate-500">Continuar sin presupuesto</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setHasPets(true);
                  setError(null);
                }}
                className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition ${
                  hasPets === true
                    ? 'border-amber-500 bg-amber-50 text-amber-950 ring-2 ring-amber-100'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <PawPrint
                  size={19}
                  className={hasPets === true ? 'text-amber-600' : 'text-slate-400'}
                />
                <div>
                  <span className="block text-sm font-bold">Sí, tengo mascotas</span>
                  <span className="text-[11px] text-slate-500">Configurar presupuesto</span>
                </div>
              </button>
            </div>

            {/* Formulario cuando tiene mascotas */}
            {hasPets === true && (
              <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      ¿Cuánto tienes presupuestado al mes para tus mascotas?
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Escribe un monto total o agrega subcategorías para que se sumen automáticamente.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => addSubcategory('')}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700 transition hover:bg-brand-100"
                  >
                    <Plus size={12} />
                    Subcategoría
                  </button>
                </div>

                {/* Plantillas rápidas */}
                <div className="flex flex-wrap gap-1.5">
                  {PET_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl}
                      type="button"
                      onClick={() => addSubcategory(tpl)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:border-amber-500 hover:bg-amber-50 hover:text-amber-800"
                    >
                      <Plus size={10} />
                      {tpl}
                    </button>
                  ))}
                </div>

                {!hasSubs ? (
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700">
                      Presupuesto mensual (COP)
                    </label>
                    <FormattedNumberInput
                      prefix="COP $"
                      value={budgetAmount}
                      onChange={setBudgetAmount}
                      placeholder="Ej. 250,000"
                      className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-14 pr-3 text-sm font-bold text-slate-900 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
                    />
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between rounded-xl bg-amber-100/70 px-3 py-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-amber-950">
                        <Layers size={13} className="text-amber-700" />
                        Suma automática ({subcategories.length})
                      </span>
                      <span className="font-bold text-amber-800">
                        {formatMoney(subsTotal)} / mes
                      </span>
                    </div>

                    {subcategories.map((sub) => (
                      <div
                        key={sub.id}
                        className="space-y-2 rounded-xl border border-slate-200 bg-white p-2.5"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={sub.name}
                            onChange={(e) => updateSubcategory(sub.id, { name: e.target.value })}
                            placeholder="Ej. Comida, Vacunas, Juguetes..."
                            className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50/50 px-2.5 py-1.5 text-xs font-medium outline-none focus:border-brand-600 focus:bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => removeSubcategory(sub.id)}
                            aria-label="Quitar subcategoría"
                            className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="mb-0.5 block text-[10px] font-medium text-slate-500">
                              Valor unitario (COP)
                            </label>
                            <FormattedNumberInput
                              value={sub.unitAmount}
                              onChange={(val) => updateSubcategory(sub.id, { unitAmount: val })}
                              placeholder="80,000"
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold outline-none focus:border-brand-600"
                            />
                          </div>
                          <div>
                            <label className="mb-0.5 block text-[10px] font-medium text-slate-500">
                              Veces al mes
                            </label>
                            <input
                              type="number"
                              min="1"
                              step="1"
                              value={sub.frequencyMonth}
                              onChange={(e) =>
                                updateSubcategory(sub.id, { frequencyMonth: e.target.value })
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold outline-none focus:border-brand-600"
                            />
                          </div>
                        </div>

                        <div className="text-right text-[11px] font-semibold text-slate-500">
                          Subtotal:{' '}
                          <span className="text-slate-900">
                            {formatMoney(num(sub.unitAmount) * freqInt(sub.frequencyMonth))}/mes
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {effectiveMonthlyTotal > 0 && (
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={recordExpense}
                      onChange={(e) => setRecordExpense(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                    />
                    <span>
                      Registrar también <strong>{formatMoney(effectiveMonthlyTotal)}</strong> como
                      gasto de {monthLabel(month)}
                    </span>
                  </label>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-white px-6 py-4">
            <button
              type="submit"
              disabled={submitting || hasPets === null}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Check size={14} />
              {submitting
                ? 'Guardando...'
                : hasPets === false
                  ? 'Continuar a MyWallet'
                  : 'Guardar presupuesto de Mascotas'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
