'use client';

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Send, Loader2 } from 'lucide-react';

export default function ChatInterface({ onResponse, context }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');
    
    // Add user message
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: userMessage,
          context 
        })
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to get response');
      }

      // Add AI response
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: data.response.answer,
        metadata: data.response
      }]);
      
      // Notify parent component
      if (onResponse) {
        onResponse(data.response);
      }
    } catch (error) {
      console.error('Error:', error);
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: 'Sorry, I encountered an error. Please try again.',
        error: true
      }]);
    } finally {
      setLoading(false);
    }
  };

  const getProvenanceBadge = (provenance) => {
    const badges = {
      'official': { label: 'Official', color: 'bg-green-500' },
      'from_book': { label: 'From Textbook', color: 'bg-blue-500' },
      'teacher': { label: 'Teacher Verified', color: 'bg-purple-500' },
      'mock': { label: 'Mock (Temporary)', color: 'bg-yellow-500' },
      'ai_explanation': { label: 'AI Explanation', color: 'bg-gray-500' }
    };
    
    const badge = badges[provenance] || badges['ai_explanation'];
    return <Badge className={`${badge.color} text-white ml-2`}>{badge.label}</Badge>;
  };

  return (
    <div className="flex flex-col h-full">
      {/* Messages - Fixed Height with Scroll */}
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            <div className="text-center">
              <h3 className="text-lg font-semibold mb-2">Ask BODHI anything!</h3>
              <p className="text-sm">Try: "Explain Chapter 3 Geography" or "Ex 3.2 Q3"</p>
            </div>
          </div>
        ) : (
          messages.map((msg, index) => (
            <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <Card className={`max-w-[80%] p-3 ${
                msg.role === 'user' 
                  ? 'bg-primary text-primary-foreground' 
                  : msg.error 
                    ? 'bg-destructive text-destructive-foreground'
                    : 'bg-muted'
              }`}>
                <div className="whitespace-pre-wrap">{msg.content}</div>
                {msg.metadata && msg.metadata.provenance && (
                  <div className="mt-2 flex items-center">
                    {getProvenanceBadge(msg.metadata.provenance)}
                    {msg.metadata.source && (
                      <span className="text-xs ml-2 opacity-75">{msg.metadata.source}</span>
                    )}
                  </div>
                )}
                {msg.metadata && msg.metadata.citations && msg.metadata.citations.length > 0 && (
                  <div className="mt-2 text-xs opacity-75">
                    <strong>Sources:</strong> {msg.metadata.citations.join(', ')}
                  </div>
                )}
              </Card>
            </div>
          ))
        )}
        {loading && (
          <div className="flex justify-start">
            <Card className="p-3 bg-muted">
              <Loader2 className="h-4 w-4 animate-spin" />
            </Card>
          </div>
        )}
        </div>
      </ScrollArea>

      {/* Input - Fixed at Bottom */}
      <form onSubmit={handleSubmit} className="p-4 border-t bg-background">
        <div className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question..."
            disabled={loading}
            className="flex-1"
          />
          <Button type="submit" disabled={loading || !input.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </div>
  );
}