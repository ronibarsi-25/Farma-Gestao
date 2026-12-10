import { useRef, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle
} from '@/components/ui/dialog';
import { Printer, X } from 'lucide-react';
import { supabase } from '@/db/supabase';

interface CartItemReceipt {
  name: string;
  quantity: number;
  unit_price: number;
  discount: number;
  total: number;
}

interface PaymentSplitReceipt {
  method: string;
  amount: number;
  installments: number;
}

const PAYMENT_LABELS: Record<string, string> = {
  dinheiro: 'Dinheiro',
  cartao_credito: 'Cartão de Crédito',
  cartao_debito: 'Cartão de Débito',
  pix: 'PIX',
  crediario: 'Crediário',
  convenio: 'Convênio',
  farmacia_popular: 'Farmácia Popular',
  epharma: 'Epharma',
  cashback: 'Cashback',
  pontos: 'Pontos de Fidelidade',
};

interface CupomFiscalProps {
  open: boolean;
  onClose: () => void;
  saleNumber: string;
  saleDate: Date;
  items: CartItemReceipt[];
  splits: PaymentSplitReceipt[];
  subtotal: number;
  discount: number;
  total: number;
  change: number;
  clientName?: string | null;
  clientCpf?: string | null;
  taxes?: { cbs: number; ibs: number; is: number };
  taxYear?: number;
  branchName?: string;
  branchCnpj?: string;
  branchAddress?: string;
  branchPhone?: string;
}

export default function CupomFiscal({
  open, onClose, saleNumber, saleDate, items, splits,
  subtotal, discount, total, change,
  clientName, clientCpf, taxes, taxYear,
  branchName: branchNameProp,
  branchCnpj: branchCnpjProp,
  branchAddress: branchAddressProp,
  branchPhone: branchPhoneProp,
}: CupomFiscalProps) {
  const printRef = useRef<HTMLDivElement>(null);

  // Carregar dados da farmácia das configurações do sistema
  const [branchName, setBranchName] = useState(branchNameProp ?? 'Farmácia');
  const [branchCnpj, setBranchCnpj] = useState(branchCnpjProp ?? '');
  const [branchAddress, setBranchAddress] = useState(branchAddressProp ?? '');
  const [branchPhone, setBranchPhone] = useState(branchPhoneProp ?? '');

  useEffect(() => {
    supabase
      .from('configurations')
      .select('key, value')
      .in('key', ['pharmacy_name', 'pharmacy_cnpj', 'pharmacy_address', 'pharmacy_phone'])
      .then(({ data }) => {
        if (!data) return;
        const map: Record<string, string> = {};
        data.forEach((r: { key: string; value: string }) => { map[r.key] = r.value; });
        if (map['pharmacy_name']) setBranchName(map['pharmacy_name']);
        if (map['pharmacy_cnpj']) setBranchCnpj(map['pharmacy_cnpj']);
        if (map['pharmacy_address']) setBranchAddress(map['pharmacy_address']);
        if (map['pharmacy_phone']) setBranchPhone(map['pharmacy_phone']);
      });
  }, []);

  const handlePrint = () => {
    const content = printRef.current?.innerHTML;
    if (!content) return;
    const win = window.open('', '_blank', 'width=320,height=700');
    if (!win) return;
    win.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Cupom Fiscal – ${saleNumber}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body {
              font-family: 'Courier New', Courier, monospace;
              font-size: 11px;
              width: 80mm;
              padding: 6mm 4mm;
              color: #000;
              background: #fff;
            }
            .center { text-align: center; }
            .bold { font-weight: bold; }
            .divider { border-top: 1px dashed #000; margin: 4px 0; }
            .row { display: flex; justify-content: space-between; gap: 4px; }
            .row-left { flex: 1; min-width: 0; word-break: break-word; }
            .row-right { white-space: nowrap; }
            .total-row { font-size: 13px; font-weight: bold; }
            .section { margin: 4px 0; }
            h1 { font-size: 13px; font-weight: bold; letter-spacing: 0.5px; }
            h2 { font-size: 11px; font-weight: bold; margin-top: 6px; }
            @media print {
              body { width: 80mm; }
              @page { size: 80mm auto; margin: 0; }
            }
          </style>
        </head>
        <body>${content}</body>
      </html>
    `);
    win.document.close();
    win.focus();
    setTimeout(() => { win.print(); win.close(); }, 300);
  };

  const fmtDate = (d: Date) =>
    d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose(); }}>
      <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md p-0 overflow-hidden">
        <DialogHeader className="px-4 pt-4 pb-2 border-b">
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2 text-base">
              <Printer className="w-4 h-4 text-primary" />
              Cupom Fiscal
            </DialogTitle>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </DialogHeader>

        {/* Printable area */}
        <div className="overflow-y-auto max-h-[60vh] px-4 py-3">
          <div
            ref={printRef}
            style={{ fontFamily: "'Courier New', Courier, monospace", fontSize: 11, color: '#000' }}
            className="select-text"
          >
            {/* Cabeçalho */}
            <div className="center section">
              <div className="bold" style={{ fontSize: 13 }}>{branchName.toUpperCase()}</div>
              <div>CNPJ: {branchCnpj}</div>
              <div>{branchAddress}</div>
              <div>Tel: {branchPhone}</div>
            </div>
            <div className="divider" />

            <div className="center section bold">*** CUPOM NÃO FISCAL ***</div>
            <div className="divider" />

            <div className="section" style={{ fontSize: 10 }}>
              <div className="row"><span>Nº Venda:</span><span className="bold">{saleNumber}</span></div>
              <div className="row"><span>Data/Hora:</span><span>{fmtDate(saleDate)}</span></div>
              {clientName && <div className="row"><span>Cliente:</span><span>{clientName}</span></div>}
              {clientCpf && <div className="row"><span>CPF:</span><span>{clientCpf}</span></div>}
            </div>
            <div className="divider" />

            {/* Itens */}
            <div className="section">
              <div className="bold" style={{ fontSize: 10, marginBottom: 3 }}>ITEM  PRODUTO                     TOTAL</div>
              {items.map((item, idx) => (
                <div key={idx} className="section" style={{ marginBottom: 3 }}>
                  <div className="row">
                    <span className="row-left">{String(idx + 1).padStart(2, '0')} {item.name}</span>
                    <span className="row-right bold">R${(Number(item.total) || 0).toFixed(2)}</span>
                  </div>
                  <div style={{ paddingLeft: 14, color: '#333', fontSize: 10 }}>
                    {item.quantity}x R${(Number(item.unit_price) || 0).toFixed(2)}
                    {item.discount > 0 && ` (-R${(Number(item.discount) || 0).toFixed(2)})`}
                  </div>
                </div>
              ))}
            </div>
            <div className="divider" />

            {/* Totais */}
            <div className="section" style={{ fontSize: 11 }}>
              <div className="row"><span>Subtotal</span><span>R$ {(Number(subtotal) || 0).toFixed(2)}</span></div>
              {discount > 0 && <div className="row"><span>Desconto</span><span>- R$ {(Number(discount) || 0).toFixed(2)}</span></div>}
              <div className="row total-row" style={{ fontSize: 13 }}><span>TOTAL</span><span>R$ {(Number(total) || 0).toFixed(2)}</span></div>
            </div>
            <div className="divider" />

            {/* Tributos da Reforma */}
            {taxes && (
              <>
                <div className="section" style={{ fontSize: 10 }}>
                  <div className="bold" style={{ marginBottom: 3 }}>TRIBUTOS — REFORMA {taxYear || ''}</div>
                  <div className="row"><span>CBS</span><span>R$ {(Number(taxes.cbs) || 0).toFixed(2)}</span></div>
                  <div className="row"><span>IBS</span><span>R$ {(Number(taxes.ibs) || 0).toFixed(2)}</span></div>
                  <div className="row"><span>IS</span><span>R$ {(Number(taxes.is) || 0).toFixed(2)}</span></div>
                  <div className="row bold"><span>Total tributos</span><span>R$ {((Number(taxes.cbs) || 0) + (Number(taxes.ibs) || 0) + (Number(taxes.is) || 0)).toFixed(2)}</span></div>
                  <div style={{ marginTop: 3, color: '#333' }}>Valores informativos para NFC-e / NF-e.</div>
                </div>
                <div className="divider" />
              </>
            )}

            {/* Pagamento */}
            <div className="section" style={{ fontSize: 11 }}>
              <div className="bold" style={{ marginBottom: 3 }}>PAGAMENTO</div>
              {splits.map((s, idx) => (
                <div key={idx} className="row">
                  <span>{PAYMENT_LABELS[s.method] ?? s.method}{s.method === 'cartao_credito' && s.installments > 1 ? ` ${s.installments}x` : ''}</span>
                  <span>R$ {(Number(s.amount) || 0).toFixed(2)}</span>
                </div>
              ))}
              {change > 0 && (
                <div className="row bold" style={{ marginTop: 3 }}>
                  <span>TROCO</span><span>R$ {(Number(change) || 0).toFixed(2)}</span>
                </div>
              )}
            </div>
            <div className="divider" />

            {/* Rodapé */}
            <div className="center section" style={{ fontSize: 10, marginTop: 6 }}>
              <div>Obrigado pela preferência!</div>
              <div style={{ marginTop: 3 }}>Este cupom não tem valor fiscal.</div>
            </div>
          </div>
        </div>

        <div className="px-4 py-3 border-t flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>Fechar</Button>
          <Button onClick={handlePrint} className="gap-2">
            <Printer className="w-4 h-4" /> Imprimir Cupom
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
