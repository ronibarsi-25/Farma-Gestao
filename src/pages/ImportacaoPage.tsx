import { useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { supabase } from '@/db/supabase';
import { UploadCloud, FileType, CheckCircle2, AlertCircle, RefreshCw, Download } from 'lucide-react';
import JSZip from 'jszip';
import Papa from 'papaparse';

import * as XLSX from 'xlsx';
import type { ProductCategory } from '@/types';

interface FilePreview {
  name: string;
  type: 'products' | 'clients' | 'suppliers' | 'database_backup' | 'unknown';
  count: number;
  data: any[];
  status: 'pending' | 'processing' | 'success' | 'error' | 'manual_action';
  error?: string;
  fileObj?: File | Blob;
}

export default function ImportacaoPage() {
  const [loading, setLoading] = useState(false);
  const [files, setFiles] = useState<FilePreview[]>([]);
  const [progress, setProgress] = useState(0);

  const determineFileType = (filename: string): FilePreview['type'] => {
    const lower = filename.toLowerCase();
    if (lower.endsWith('.bak') || lower.endsWith('.sql') || lower.endsWith('.backup') || lower.endsWith('.dmp') || lower.endsWith('.dump') || lower.endsWith('.fdb')) return 'database_backup';
    if (lower.includes('produto') || lower.includes('product') || lower.includes('estoque')) return 'products';
    if (lower.includes('cliente') || lower.includes('client')) return 'clients';
    if (lower.includes('fornecedor') || lower.includes('supplier')) return 'suppliers';
    return 'unknown';
  };

  const parseCSV = (content: string): any[] => {
    // Auto-detecta delimitador: conta ocorrências de ; e , na primeira linha
    const firstLine = content.split('\n')[0] || '';
    const semicolons = (firstLine.match(/;/g) || []).length;
    const commas = (firstLine.match(/,/g) || []).length;
    const delimiter = semicolons >= commas ? ';' : ',';

    const parsed = Papa.parse(content, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: false, // manter tudo como string para evitar conversão indesejada de CPF
      delimiter,
    });
    return parsed.data || [];
  };

  // Detecta e extrai dados do relatório XLS com layout fixo a partir de arrays brutos (header:1)
  // Formato: col0=Código, col2=Descrição, col8=Lab, col11=Estoque, col13=CustoUnit, col18=VendaUnit
  const parseReportXLSRaw = (rawRows: any[][]): { isReport: boolean; products: any[] } => {
    // Heuristic: procura nas primeiras 10 linhas palavras-chave do relatório Autofarma/Drogavida
    const firstText = rawRows.slice(0, 10).map(r => r.join(' ').toLowerCase()).join(' ');
    const isReport = ['avalia', 'drogavida', 'autofarma', 'grupo principal'].some(k => firstText.includes(k));
    if (!isReport) return { isReport: false, products: [] };

    const groupMap: Record<string, ProductCategory> = {
      'alimento': 'outro', 'higiene': 'higiene', 'cosmet': 'cosmetico',
      'medic': 'medicamento', 'suplem': 'suplemento', 'vitamin': 'suplemento',
      'equip': 'equipamento', 'perfum': 'cosmetico', 'beleza': 'cosmetico',
      'farm': 'medicamento', 'fitoterap': 'medicamento', 'dermato': 'cosmetico',
      'bebe': 'higiene', 'infant': 'higiene',
    };

    let currentGroup: ProductCategory = 'outro';
    const products: any[] = [];

    for (const row of rawRows) {
      // col1 pode conter "GRUPO PRINCIPAL: XXXXX"
      const col1 = String(row[1] ?? '').trim().toLowerCase();
      if (col1.startsWith('grupo principal:')) {
        const gt = col1.replace('grupo principal:', '').trim();
        currentGroup = 'outro';
        for (const [k, v] of Object.entries(groupMap)) {
          if (gt.includes(k)) { currentGroup = v; break; }
        }
        continue;
      }

      // col0 deve ser um número (código interno)
      const codigoRaw = row[0];
      const codigo = typeof codigoRaw === 'number' ? codigoRaw : parseFloat(String(codigoRaw));
      if (!codigo || codigo <= 0 || isNaN(codigo)) continue;

      const nome = String(row[2] ?? '').trim().replace(/,$/, '').trim();
      if (!nome || nome.toLowerCase().includes('descrição') || nome.toLowerCase().includes('total')) continue;

      const barcode = String(Math.round(codigo));
      const price = parseFloat(String(row[18] ?? '0').replace(',', '.')) || 0;
      const cost_price = parseFloat(String(row[13] ?? '0').replace(',', '.')) || 0;
      const stock_quantity = parseInt(String(row[11] ?? '0'), 10) || 0;
      const description = String(row[8] ?? '').trim() || null;

      products.push({
        barcode,
        name: nome.substring(0, 100),
        description,
        price,
        cost_price,
        stock_quantity,
        min_stock: 5,
        category: currentGroup,
        is_active: true,
      });
    }
    return { isReport: true, products };
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const allowedExts = ['zip', 'csv', 'json', 'xlsx', 'xls', 'bak', 'sql', 'backup', 'dmp', 'dump', 'fdb'];
    
    if (!allowedExts.includes(ext)) {
      toast.error('Formato não suportado. Envie .zip, .csv, .xlsx, .json, ou arquivos de backup (.bak, .sql, .dmp, etc)');
      return;
    }

    setLoading(true);
    setFiles([]);
    setProgress(0);

    try {
      const foundFiles: FilePreview[] = [];

      if (ext === 'zip') {
        const zip = new JSZip();
        const contents = await zip.loadAsync(file);
        
        for (const [filename, zipEntry] of Object.entries(contents.files)) {
          if (zipEntry.dir) continue;
          
          const entryExt = filename.split('.').pop()?.toLowerCase();
          
          if (entryExt === 'csv') {
            const csvContent = await zipEntry.async('string');
            const data = parseCSV(csvContent);
            if (data.length > 0) {
              foundFiles.push({ name: filename, type: determineFileType(filename), count: data.length, data, status: 'pending' });
            }
          } else if (entryExt === 'json') {
            const jsonContent = await zipEntry.async('string');
            try {
              const data = JSON.parse(jsonContent);
              if (Array.isArray(data) && data.length > 0) {
                foundFiles.push({ name: filename, type: determineFileType(filename), count: data.length, data, status: 'pending' });
              }
            } catch (e) {}
          } else if (['bak', 'sql', 'backup', 'dmp', 'dump', 'fdb'].includes(entryExt || '')) {
             const blob = await zipEntry.async('blob');
             foundFiles.push({ name: filename, type: 'database_backup', count: 0, data: [], status: 'pending', fileObj: blob });
          }
        }
      } else if (ext === 'csv') {
        const text = await file.text();
        const data = parseCSV(text);
        if (data.length > 0) {
          foundFiles.push({ name: file.name, type: determineFileType(file.name), count: data.length, data, status: 'pending' });
        }
      } else if (ext === 'json') {
        const text = await file.text();
        try {
          const data = JSON.parse(text);
          if (Array.isArray(data) && data.length > 0) {
            foundFiles.push({ name: file.name, type: determineFileType(file.name), count: data.length, data, status: 'pending' });
          }
        } catch (e) {
          throw new Error('Arquivo JSON inválido.');
        }
      } else if (ext === 'xlsx' || ext === 'xls') {
        const arrayBuffer = await file.arrayBuffer();
        const workbook = XLSX.read(arrayBuffer, { type: 'array', cellDates: true });

        workbook.SheetNames.forEach(sheetName => {
          const sheet = workbook.Sheets[sheetName];
          // Read as raw 2D array to detect report-style layouts
          const rawRows: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

          const { isReport, products: reportProducts } = parseReportXLSRaw(rawRows);
          if (isReport && reportProducts.length > 0) {
            const simulatedName = `${file.name} - ${sheetName}`;
            foundFiles.push({ name: simulatedName, type: 'products', count: reportProducts.length, data: reportProducts, status: 'pending' });
            return;
          }

          // Standard layout: find first non-empty row to use as header
          const headerIdx = rawRows.findIndex(r => r.some(c => String(c).trim() !== ''));
          if (headerIdx === -1) return;
          const headers: string[] = rawRows[headerIdx].map((c: any) => String(c).trim());
          const dataRows = rawRows.slice(headerIdx + 1)
            .filter(r => r.some(c => String(c).trim() !== ''))
            .map(r => {
              const obj: Record<string, any> = {};
              headers.forEach((h, i) => { obj[h || `col_${i}`] = r[i] ?? ''; });
              return obj;
            });

          if (dataRows.length > 0) {
            const simulatedName = `${file.name} - ${sheetName}`;
            const fileType = determineFileType(sheetName) !== 'unknown' ? determineFileType(sheetName) : determineFileType(file.name);
            foundFiles.push({ name: simulatedName, type: fileType, count: dataRows.length, data: dataRows, status: 'pending' });
          }
        });
      } else if (['bak', 'sql', 'backup', 'dmp', 'dump', 'fdb'].includes(ext)) {
        foundFiles.push({ name: file.name, type: 'database_backup', count: 0, data: [], status: 'pending', fileObj: file });
      }

      setFiles(foundFiles);
      if (foundFiles.length === 0) {
        toast.warning('Nenhum dado válido encontrado para importação.');
      } else {
        const hasBackup = foundFiles.some(f => f.type === 'database_backup');
        if (hasBackup) {
          toast.info('Arquivo de backup bruto detectado. Será enviado ao suporte técnico.');
        } else {
          toast.success(`${foundFiles.length} arquivo(s) preparado(s) para importação.`);
        }
      }
    } catch (error: any) {
      console.error('Erro ao ler arquivo:', error);
      toast.error('Erro ao ler o arquivo: ' + error.message);
    } finally {
      setLoading(false);
      e.target.value = '';
    }
  };

  const processImport = async () => {
    if (files.length === 0) return;
    
    setLoading(true);
    setProgress(0);
    const totalFiles = files.filter(f => f.type !== 'unknown').length;
    let processedFiles = 0;

    const newFiles = [...files];

    for (let i = 0; i < newFiles.length; i++) {
      const file = newFiles[i];
      if (file.type === 'unknown' || file.status === 'success') continue;

      file.status = 'processing';
      setFiles([...newFiles]);

      try {
        if (file.type === 'products') {
          await importProducts(file.data);
        } else if (file.type === 'clients') {
          await importClients(file.data);
        } else if (file.type === 'suppliers') {
          await importSuppliers(file.data);
        } else if (file.type === 'database_backup') {
          await uploadBackup(file);
        }
        
        file.status = 'success';
      } catch (error: any) {
        console.error(`Erro ao importar ${file.name}:`, error);
        file.status = 'error';
        file.error = error.message;
      }

      processedFiles++;
      setProgress((processedFiles / totalFiles) * 100);
      setFiles([...newFiles]);
    }

    setLoading(false);
    toast.success('Processo de importação concluído!');
  };

  // Upload Raw Database Backup to Storage
  const uploadBackup = async (file: FilePreview) => {
    if (!file.fileObj) throw new Error('Arquivo original não encontrado.');
    const ext = file.name.split('.').pop();
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`;
    
    const { error } = await supabase.storage.from('backups').upload(fileName, file.fileObj);
    if (error) {
      throw new Error(`Falha ao enviar backup: ${error.message}`);
    }
  };

  // Normaliza categoria para valores do enum product_category
  const normalizeCategory = (value?: string): ProductCategory => {
    if (!value) return 'outro';
    const v = value.toString().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/s$/, '');
    if (v.includes('medic') || v.includes('remedio') || v.includes('farm')) return 'medicamento';
    if (v.includes('higien') || v.includes('higi')) return 'higiene';
    if (v.includes('cosmet') || v.includes('beleza')) return 'cosmetico';
    if (v.includes('suplem') || v.includes('vitamin')) return 'suplemento';
    if (v.includes('equip') || v.includes('aparelh')) return 'equipamento';
    return 'outro';
  };

  // Heuristic mapping for Products
  const importProducts = async (data: any[]) => {
    const records = data.map(row => {
      // Se o objeto já tem as chaves do relatório parseado (barcode, name, price...) usa direto
      if ('barcode' in row && 'name' in row && 'price' in row) {
        const name = String(row.name ?? '').trim();
        if (!name) return null; // Pula linhas sem nome
        return {
          name: name.substring(0, 100),
          description: row.description ?? null,
          barcode: row.barcode ? String(row.barcode) : null,
          price: parseFloat(row.price) || 0,
          cost_price: parseFloat(row.cost_price) || 0,
          stock_quantity: parseInt(row.stock_quantity, 10) || 0,
          min_stock: parseInt(row.min_stock, 10) || 5,
          category: row.category ?? 'outro',
          is_active: true,
        };
      }

      // Mapeamento heurístico para planilhas padrão
      const getVal = (keys: string[]) => {
        const foundKey = Object.keys(row).find(k => keys.some(match => k.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(match)));
        return foundKey ? row[foundKey] : null;
      };

      const name = getVal(['nome', 'name', 'produto', 'desc', 'descr'])?.toString().trim() || '';
      if (!name) return null; // Pula linhas sem nome

      return {
        name: name.substring(0, 100),
        description: getVal(['desc', 'detalhe', 'observ'])?.toString() || null,
        barcode: getVal(['ean', 'barras', 'codigo', 'code', 'barra', 'cod'])?.toString() || null,
        price: parseFloat(getVal(['preco', 'venda', 'price', 'valor']) || '0'),
        cost_price: parseFloat(getVal(['custo', 'cost']) || '0'),
        stock_quantity: parseInt(getVal(['estoque', 'qtd', 'quantidade', 'stock', 'saldo']) || '0', 10),
        min_stock: parseInt(getVal(['min', 'minimo']) || '5', 10),
        category: normalizeCategory(getVal(['cat', 'grupo', 'secao'])?.toString()),
        is_active: true,
      };
    }).filter(Boolean) as any[]; // Remove nulos

    if (records.length === 0) {
      throw new Error('Nenhum produto com nome válido encontrado na planilha. Verifique o formato do arquivo.');
    }

    // Usar upsert para evitar erros de duplicidade no código de barras
    const chunkSize = 200;
    for (let i = 0; i < records.length; i += chunkSize) {
      const chunk = records.slice(i, i + chunkSize);
      // Produtos sem barcode: usar insert (sem conflito)
      const withBarcode = chunk.filter(r => r.barcode);
      const withoutBarcode = chunk.filter(r => !r.barcode);

      if (withBarcode.length > 0) {
        const { error } = await supabase
          .from('products')
          .upsert(withBarcode, { onConflict: 'barcode', ignoreDuplicates: true });
        if (error) throw new Error(`Erro ao importar produtos: ${error.message}`);
      }
      if (withoutBarcode.length > 0) {
        const { error } = await supabase.from('products').insert(withoutBarcode);
        if (error) throw new Error(`Erro ao inserir produtos sem código: ${error.message}`);
      }
    }
  };

  // Heuristic mapping for Clients
  const importClients = async (data: any[]) => {
    const records = data.map(row => {
      const getVal = (keys: string[]) => {
        const foundKey = Object.keys(row).find(k =>
          keys.some(match => k.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(match))
        );
        return foundKey ? row[foundKey] : null;
      };

      const cpfRaw = getVal(['cpf', 'cnpj', 'doc', 'documento', 'identidade'])?.toString().replace(/\D/g, '') || null;
      // CPF válido deve ter 11 dígitos (ou CNPJ com 14)
      const cpf = cpfRaw && (cpfRaw.length === 11 || cpfRaw.length === 14) ? cpfRaw : null;

      const nameRaw = getVal(['nome', 'name', 'cliente', 'razao', 'paciente'])?.toString().trim() || '';

      return {
        name: nameRaw.substring(0, 100) || null,
        cpf,
        email: getVal(['email', 'mail'])?.toString().toLowerCase().trim() || null,
        phone: getVal(['tel', 'cel', 'fone', 'telefone', 'celular', 'contato'])?.toString().replace(/[^\d\s\-\(\)\+]/g, '').trim() || null,
        address: getVal(['end', 'rua', 'address', 'logradouro', 'endereco'])?.toString().trim() || null,
        city: getVal(['cidade', 'mun', 'city', 'municipio'])?.toString().trim() || null,
        state: getVal(['estado', 'uf', 'state'])?.toString().trim().substring(0, 2).toUpperCase() || null,
        zip_code: getVal(['cep', 'zip', 'postal'])?.toString().replace(/\D/g, '').trim() || null,
        is_active: true,
      };
    }).filter(r => r.name && r.name.length > 1); // filtra linhas sem nome válido

    // Separar: com CPF (upsert por conflito) e sem CPF (insert direto)
    const withCpf = records.filter(r => r.cpf !== null);
    const withoutCpf = records.filter(r => r.cpf === null);

    const chunkSize = 200;

    // Upsert para registros com CPF
    for (let i = 0; i < withCpf.length; i += chunkSize) {
      const chunk = withCpf.slice(i, i + chunkSize);
      const { error } = await supabase
        .from('clients')
        .upsert(chunk, { onConflict: 'cpf', ignoreDuplicates: true });
      if (error) throw new Error(`Erro ao importar clientes (cpf): ${error.message}`);
    }

    // Insert para registros sem CPF (não há como detectar duplicatas)
    for (let i = 0; i < withoutCpf.length; i += chunkSize) {
      const chunk = withoutCpf.slice(i, i + chunkSize);
      const { error } = await supabase.from('clients').insert(chunk);
      if (error) throw new Error(`Erro ao importar clientes (sem cpf): ${error.message}`);
    }
  };

  // Heuristic mapping for Suppliers
  const importSuppliers = async (data: any[]) => {
    const records = data.map(row => {
      const getVal = (keys: string[]) => {
        const foundKey = Object.keys(row).find(k => keys.some(match => k.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(match)));
        return foundKey ? row[foundKey] : null;
      };

      const companyName = getVal(['razao', 'nome', 'empresa', 'fornecedor'])?.toString().substring(0, 100) || 'Fornecedor sem nome';
      return {
        name: companyName,
        cnpj: getVal(['cnpj', 'cpf', 'doc'])?.toString() || null,
        email: getVal(['email', 'mail'])?.toString() || null,
        phone: getVal(['tel', 'cel', 'fone'])?.toString() || null,
        address: getVal(['end', 'rua'])?.toString() || null,
        contact_name: getVal(['fantasia', 'trade', 'contato'])?.toString() || null,
        is_active: true,
      };
    });

    const chunkSize = 200;
    for (let i = 0; i < records.length; i += chunkSize) {
      const chunk = records.slice(i, i + chunkSize);
      const { error } = await supabase
        .from('suppliers')
        .upsert(chunk, { onConflict: 'cnpj', ignoreDuplicates: false });
      if (error) {
        const { error: insertErr } = await supabase.from('suppliers').insert(chunk);
        if (insertErr) throw insertErr;
      }
    }
  };

  // Gera e baixa template CSV para clientes
  const downloadClientTemplate = () => {
    const header = 'nome;cpf;telefone;email;endereco;cidade;estado;cep;data_nascimento';
    const example = 'Maria da Silva;123.456.789-00;(31) 98765-4321;maria@email.com;Rua das Flores, 100;Belo Horizonte;MG;30000-000;1985-06-15';
    const csv = `${header}\n${example}\n`;
    downloadBlob(csv, 'modelo_clientes.csv');
  };

  // Gera e baixa template CSV para produtos
  const downloadProductTemplate = () => {
    const header = 'nome;codigo_barras;categoria;preco_custo;preco_venda;estoque_atual;estoque_minimo;descricao';
    const example = 'Amoxicilina 500mg 21 comprimidos;7891234560002;Medicamento;12.50;24.90;100;10;Antibiótico de amplo espectro';
    const csv = `${header}\n${example}\n`;
    downloadBlob(csv, 'modelo_produtos.csv');
  };

  // Gera e baixa template CSV para fornecedores
  const downloadSupplierTemplate = () => {
    const header = 'nome;cnpj;telefone;email;endereco;nome_contato';
    const example = 'Distribuidora de Medicamentos Ltda;12.345.678/0001-90;(31) 3333-4444;contato@distribuidora.com;Av. Industrial, 500;João Silva';
    const csv = `${header}\n${example}\n`;
    downloadBlob(csv, 'modelo_fornecedores.csv');
  };

  const downloadBlob = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Importação de Dados</h1>
          <p className="text-muted-foreground mt-1">
            Importe cadastros de outros sistemas enviando arquivos (.zip, .csv, .xlsx, .json) ou backups (.bak, .sql, .dmp).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-1 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Enviar Arquivo</CardTitle>
                <CardDescription>
                  O arquivo pode ser planilhas isoladas, um ZIP com várias planilhas, ou um backup de banco de dados bruto.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 flex flex-col items-center justify-center text-center bg-muted/10 transition-colors hover:bg-muted/20">
                  <UploadCloud className="h-10 w-10 text-muted-foreground mb-4" />
                  <p className="text-sm font-medium mb-1">Arraste e solte ou clique para selecionar</p>
                  <p className="text-xs text-muted-foreground mb-4">Formatos: .zip, .csv, .xlsx, .json, .bak, .sql, .dmp</p>
                  <div className="relative">
                    <Button variant="secondary" disabled={loading} type="button" onClick={() => {
                      const el = document.getElementById('zip-upload');
                      if (el) el.click();
                    }}>
                      Selecionar Arquivo
                    </Button>
                    <input
                      id="zip-upload"
                      type="file"
                      accept=".zip,application/zip,.csv,.xlsx,.xls,.json,.bak,.sql,.backup,.dmp,.dump,.fdb"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      onChange={handleFileUpload}
                      disabled={loading}
                    />
                  </div>
                </div>

                <div className="bg-blue-500/10 p-4 rounded-lg border border-blue-500/20 text-sm text-blue-700 dark:text-blue-400">
                  <p className="font-semibold mb-1 flex items-center gap-1">
                    <InfoIcon /> Como funciona?
                  </p>
                  <ul className="list-disc pl-4 space-y-1 mt-2 text-xs">
                    <li>Relatório de estoque Autofarma/Drogavida (.xls) é detectado automaticamente e os produtos são atualizados sem duplicar.</li>
                    <li>Para planilhas padrão, colunas são mapeadas automaticamente (nome, preço, cpf, etc).</li>
                    <li>Backups (.bak, .sql, etc) são enviados com segurança ao Suporte Técnico.</li>
                  </ul>
                </div>

                <div className="bg-muted/40 p-4 rounded-lg border text-sm">
                  <p className="font-semibold mb-2 flex items-center gap-1 text-foreground">
                    <Download className="h-4 w-4" /> Modelos de Planilha
                  </p>
                  <p className="text-xs text-muted-foreground mb-3">Baixe os modelos CSV para importar com as colunas corretas.</p>
                  <div className="space-y-2">
                    <Button variant="outline" size="sm" className="w-full" onClick={downloadClientTemplate}>
                      <Download className="h-3 w-3 mr-2" />
                      Baixar Modelo de Clientes (.csv)
                    </Button>
                    <Button variant="outline" size="sm" className="w-full" onClick={downloadProductTemplate}>
                      <Download className="h-3 w-3 mr-2" />
                      Baixar Modelo de Produtos (.csv)
                    </Button>
                    <Button variant="outline" size="sm" className="w-full" onClick={downloadSupplierTemplate}>
                      <Download className="h-3 w-3 mr-2" />
                      Baixar Modelo de Fornecedores (.csv)
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="md:col-span-2 space-y-6">
            <Card className="h-full flex flex-col">
              <CardHeader>
                <CardTitle>Arquivos Identificados</CardTitle>
                <CardDescription>
                  Revise os arquivos encontrados antes de processar a importação.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col">
                {files.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground py-12">
                    <FileType className="h-12 w-12 mb-3 opacity-20" />
                    <p>Nenhum arquivo processado ainda.</p>
                  </div>
                ) : (
                  <div className="space-y-4 flex-1">
                    <div className="space-y-3">
                      {files.map((file, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 border rounded-md bg-card">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-primary/10 rounded-md">
                              <FileType className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                              <p className="font-medium text-sm">{file.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {file.count} registros • {
                                  file.type === 'products' ? 'Produtos' :
                                  file.type === 'clients' ? 'Clientes' :
                                  file.type === 'suppliers' ? 'Fornecedores' : 
                                  file.type === 'database_backup' ? 'Backup de Banco de Dados' : 'Desconhecido (ignorado)'
                                }
                              </p>
                            </div>
                          </div>
                          
                          <div>
                            {file.status === 'pending' && <Badge variant="secondary">Pendente</Badge>}
                            {file.status === 'processing' && <Badge variant="outline" className="text-blue-500"><RefreshCw className="w-3 h-3 mr-1 animate-spin"/> Processando</Badge>}
                            {file.status === 'success' && file.type !== 'database_backup' && <Badge className="bg-green-500 hover:bg-green-600"><CheckCircle2 className="w-3 h-3 mr-1"/> Sucesso</Badge>}
                            {file.status === 'success' && file.type === 'database_backup' && <Badge className="bg-blue-500 hover:bg-blue-600"><CheckCircle2 className="w-3 h-3 mr-1"/> Enviado p/ Suporte</Badge>}
                            {file.status === 'error' && <Badge variant="destructive" title={file.error}><AlertCircle className="w-3 h-3 mr-1"/> Erro</Badge>}
                            {file.status === 'manual_action' && <Badge variant="outline" className="text-amber-500 border-amber-500"><AlertCircle className="w-3 h-3 mr-1"/> Ação Manual</Badge>}
                          </div>
                        </div>
                      ))}
                    </div>

                    {progress > 0 && (
                      <div className="space-y-2 mt-6 p-4 bg-muted/30 rounded-lg">
                        <div className="flex justify-between text-sm">
                          <span className="font-medium">Progresso da Importação</span>
                          <span>{Math.round(progress)}%</span>
                        </div>
                        <Progress value={progress} className="h-2" />
                      </div>
                    )}
                  </div>
                )}
                
                {files.length > 0 && (
                  <div className="mt-auto pt-6 flex justify-end">
                    <Button 
                      onClick={processImport} 
                      disabled={loading || files.every(f => f.status === 'success' || f.type === 'unknown')}
                      className="w-full sm:w-auto"
                    >
                      {loading ? 'Processando Importação...' : 'Processar Arquivos Válidos'}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}

function InfoIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M12 16v-4"></path><path d="M12 8h.01"></path></svg>
  );
}
