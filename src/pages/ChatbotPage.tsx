import { useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Bot, Send, User } from 'lucide-react';

interface Message { role: 'user' | 'bot'; text: string }

const FAQ: Record<string, string> = {
  'horário': 'Nosso horário de funcionamento é de segunda a sábado, das 8h às 20h.',
  'endereço': 'Estamos localizados na Rua Exemplo, 123, Centro.',
  'telefone': 'Nosso telefone é (11) 1234-5678.',
  'entrega': 'Realizamos entregas em toda a cidade. Consulte nossa equipe para mais informações.',
  'manipulação': 'Trabalhamos com receituário de manipulação. Traga sua receita médica e nos consulte.',
  'controlado': 'Para medicamentos controlados, é necessário apresentar receita médica válida.',
  'convênio': 'Aceitamos os principais convênios de saúde. Consulte nossa lista de convênios.',
  'preço': 'Para consultar preços específicos, entre em contato pelo telefone ou visite nossa farmácia.',
};

function getReply(msg: string): string {
  const lower = msg.toLowerCase();
  for (const [key, val] of Object.entries(FAQ)) {
    if (lower.includes(key)) return val;
  }
  return 'Não encontrei informações específicas para sua dúvida. Por favor, entre em contato com nossa equipe pelo telefone ou WhatsApp para atendimento personalizado.';
}

export default function ChatbotPage() {
  const [messages, setMessages] = useState<Message[]>([{ role: 'bot', text: 'Olá! Sou o assistente virtual da farmácia. Como posso ajudar? Pergunte sobre horários, endereço, entregas, medicamentos e mais!' }]);
  const [input, setInput] = useState('');

  const send = () => {
    if (!input.trim()) return;
    const userMsg: Message = { role: 'user', text: input };
    const botMsg: Message = { role: 'bot', text: getReply(input) };
    setMessages(prev => [...prev, userMsg, botMsg]);
    setInput('');
  };

  const handleKey = (e: React.KeyboardEvent) => { if (e.key === 'Enter') send(); };

  return (
    <MainLayout>
      <div className="space-y-4 max-w-2xl">
        <h1 className="text-xl font-bold flex items-center gap-2"><Bot className="w-5 h-5 text-primary" />Chatbot – Atendimento Automatizado</h1>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Tópicos disponíveis: horário, endereço, telefone, entrega, manipulação, controlado, convênio, preço</CardTitle></CardHeader>
          <CardContent className="p-0">
            <div className="h-96 overflow-y-auto p-4 space-y-3">
              {messages.map((m, i) => (
                <div key={i} className={`flex items-start gap-2 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${m.role === 'bot' ? 'bg-primary/10' : 'bg-muted'}`}>
                    {m.role === 'bot' ? <Bot className="w-4 h-4 text-primary" /> : <User className="w-4 h-4" />}
                  </div>
                  <div className={`max-w-[75%] rounded-xl px-3 py-2 text-sm ${m.role === 'bot' ? 'bg-muted text-foreground' : 'bg-primary text-primary-foreground'}`}>
                    {m.text}
                  </div>
                </div>
              ))}
            </div>
            <div className="p-3 border-t flex gap-2">
              <Input placeholder="Digite sua dúvida..." value={input} onChange={e => setInput(e.target.value)} onKeyDown={handleKey} className="flex-1" />
              <Button onClick={send} size="icon"><Send className="w-4 h-4" /></Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
