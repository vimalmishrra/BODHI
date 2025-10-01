'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { BookOpen, ChevronRight, X } from 'lucide-react';

export default function RightCanvas({ type, data, onClose }) {
  if (!type || !data) return null;

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 border-b">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <BookOpen className="h-5 w-5" />
          {type === 'textbook' && 'Textbook Viewer'}
          {type === 'exercise' && 'Exercise Answer'}
          {type === 'tutorial' && 'Concept Tutorial'}
        </CardTitle>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="flex-1 p-0">
        {type === 'textbook' && <TextbookViewer data={data} />}
        {type === 'exercise' && <ExerciseViewer data={data} />}
        {type === 'tutorial' && <TutorialViewer data={data} />}
      </CardContent>
    </Card>
  );
}

function TextbookViewer({ data }) {
  const [chapters, setChapters] = useState([]);
  const [selectedChapter, setSelectedChapter] = useState(null);
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (data.bookId) {
      loadChapters(data.bookId);
    }
  }, [data.bookId]);

  const loadChapters = async (bookId) => {
    try {
      const response = await fetch(`/api/books/${bookId}/chapters`);
      const result = await response.json();
      setChapters(result.chapters || []);
      
      // Auto-select chapter if specified
      if (data.chapterNumber) {
        const chapter = result.chapters.find(c => c.number === data.chapterNumber);
        if (chapter) {
          selectChapter(chapter);
        }
      }
    } catch (error) {
      console.error('Error loading chapters:', error);
    }
  };

  const selectChapter = async (chapter) => {
    setSelectedChapter(chapter);
    setLoading(true);
    
    try {
      const response = await fetch(`/api/textbook-content?chapterId=${chapter.id}`);
      const result = await response.json();
      setContent(result.content);
    } catch (error) {
      console.error('Error loading content:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-full">
      {/* Chapter list */}
      <div className="w-64 border-r">
        <ScrollArea className="h-full">
          <div className="p-4 space-y-2">
            <h3 className="font-semibold text-sm text-muted-foreground mb-3">CHAPTERS</h3>
            {chapters.map(chapter => (
              <Button
                key={chapter.id}
                variant={selectedChapter?.id === chapter.id ? "secondary" : "ghost"}
                className="w-full justify-start text-left"
                onClick={() => selectChapter(chapter)}
              >
                <ChevronRight className="h-4 w-4 mr-2" />
                <div className="flex-1">
                  <div className="text-xs font-semibold">Ch {chapter.number}</div>
                  <div className="text-xs truncate">{chapter.title}</div>
                </div>
              </Button>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Content area */}
      <div className="flex-1">
        <ScrollArea className="h-full">
          <div className="p-6">
            {loading ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-muted-foreground">Loading...</div>
              </div>
            ) : selectedChapter && content ? (
              <div>
                <div className="mb-4">
                  <h2 className="text-2xl font-bold mb-2">{selectedChapter.title}</h2>
                  {content.provenance === 'mock' && (
                    <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-300">
                      Mock Content - Will be replaced with real textbook
                    </Badge>
                  )}
                </div>
                <div className="prose prose-sm max-w-none">
                  <p className="text-base leading-relaxed">{content.content}</p>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                Select a chapter to view content
              </div>
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}

function ExerciseViewer({ data }) {
  return (
    <ScrollArea className="h-full">
      <div className="p-6">
        <div className="mb-4">
          <h3 className="text-lg font-semibold mb-2">{data.source}</h3>
          {data.question && (
            <Card className="bg-muted p-4 mb-4">
              <p className="font-medium">{data.question}</p>
            </Card>
          )}
        </div>
        <div>
          <h4 className="font-semibold mb-2 flex items-center">
            Answer
            {data.provenance === 'mock' && (
              <Badge variant="outline" className="ml-2 bg-yellow-50 text-yellow-700 border-yellow-300">
                Mock (Temporary)
              </Badge>
            )}
          </h4>
          <div className="prose prose-sm max-w-none">
            <p className="whitespace-pre-wrap">{data.answer}</p>
          </div>
        </div>
      </div>
    </ScrollArea>
  );
}

function TutorialViewer({ data }) {
  return (
    <ScrollArea className="h-full">
      <div className="p-6">
        <div className="prose prose-sm max-w-none">
          <p className="whitespace-pre-wrap">{data.answer}</p>
        </div>
        {data.citations && data.citations.length > 0 && (
          <div className="mt-6 p-4 bg-muted rounded-lg">
            <h4 className="font-semibold mb-2 text-sm">References</h4>
            <ul className="text-sm space-y-1">
              {data.citations.map((citation, idx) => (
                <li key={idx}>{citation}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </ScrollArea>
  );
}