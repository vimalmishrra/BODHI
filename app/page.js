'use client';

import { useState, useEffect } from 'react';
import ChatInterface from '@/components/ChatInterface';
import RightCanvas from '@/components/RightCanvas';
import HomeDashboard from '@/components/HomeDashboard';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BookOpen, Home, Calendar, BookMarked, GraduationCap, Bell } from 'lucide-react';

export default function App() {
  const [currentView, setCurrentView] = useState('home');
  const [canvasData, setCanvasData] = useState(null);
  const [student, setStudent] = useState({
    name: 'Student',
    board: 'CBSE',
    boardId: null,
    class: 10,
    role: 'student'
  });
  const [boards, setBoards] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [books, setBooks] = useState([]);
  const [selectedBook, setSelectedBook] = useState(null);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      // Seed mock data first
      await fetch('/api/seed');
      
      // Load boards
      const boardsRes = await fetch('/api/boards');
      const boardsData = await boardsRes.json();
      setBoards(boardsData.boards || []);
      
      // Load subjects
      const subjectsRes = await fetch('/api/subjects');
      const subjectsData = await subjectsRes.json();
      setSubjects(subjectsData.subjects || []);
      
      // Set defaults
      if (boardsData.boards && boardsData.boards.length > 0) {
        const cbse = boardsData.boards.find(b => b.code === 'CBSE') || boardsData.boards[0];
        setStudent(prev => ({ ...prev, boardId: cbse.id, board: cbse.code }));
        
        if (subjectsData.subjects && subjectsData.subjects.length > 0) {
          const geo = subjectsData.subjects.find(s => s.code === 'GEO');
          if (geo) {
            setSelectedSubject(geo);
            loadBooks(cbse.id, 10, geo.id);
          }
        }
      }
      
      setInitialized(true);
    } catch (error) {
      console.error('Error initializing app:', error);
    }
  };

  const loadBooks = async (boardId, classGrade, subjectId) => {
    try {
      const response = await fetch(`/api/books?boardId=${boardId}&classGrade=${classGrade}&subjectId=${subjectId}`);
      const data = await response.json();
      setBooks(data.books || []);
      if (data.books && data.books.length > 0) {
        setSelectedBook(data.books[0]);
      }
    } catch (error) {
      console.error('Error loading books:', error);
    }
  };

  const handleChatResponse = (response) => {
    // Determine canvas type based on response type
    if (response.type === 'fixed_qa') {
      setCanvasData({
        type: 'exercise',
        data: response
      });
    } else if (response.type === 'llm_generated' && response.provenance === 'from_book') {
      setCanvasData({
        type: 'tutorial',
        data: response
      });
    } else {
      // Check if query mentions chapter
      const chapterMatch = response.query?.match(/chapter\s*(\d+)/i);
      if (chapterMatch && selectedBook) {
        setCanvasData({
          type: 'textbook',
          data: {
            bookId: selectedBook.id,
            chapterNumber: parseInt(chapterMatch[1])
          }
        });
      }
    }
  };

  const handleSubjectChange = (subjectId) => {
    const subject = subjects.find(s => s.id === subjectId);
    setSelectedSubject(subject);
    if (student.boardId && student.class) {
      loadBooks(student.boardId, student.class, subjectId);
    }
  };

  const getContext = () => ({
    boardId: student.boardId,
    subjectId: selectedSubject?.id,
    board: student.board,
    class: student.class,
    subject: selectedSubject?.name || 'General',
    sessionId: `session-${Date.now()}`
  });

  const openTextbook = () => {
    if (selectedBook) {
      setCanvasData({
        type: 'textbook',
        data: {
          bookId: selectedBook.id,
          chapterNumber: null
        }
      });
    }
  };

  if (!initialized) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-2xl font-bold mb-2">Initializing BODHI...</div>
          <div className="text-muted-foreground">Setting up your learning environment</div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Top Navigation Bar */}
      <header className="border-b bg-card">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-primary">BODHI</h1>
            <Badge variant="outline" className="text-xs">AI Tutor</Badge>
          </div>
          
          <div className="flex items-center gap-4">
            <Select value={selectedSubject?.id} onValueChange={handleSubjectChange}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Select subject" />
              </SelectTrigger>
              <SelectContent>
                {subjects.map(subject => (
                  <SelectItem key={subject.id} value={subject.id}>
                    {subject.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-muted-foreground" />
              <Badge variant="secondary" className="text-xs">
                {student.board} | Class {student.class}
              </Badge>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar */}
        <aside className="w-64 border-r bg-card p-4">
          <nav className="space-y-2">
            <Button 
              variant={currentView === 'home' ? 'secondary' : 'ghost'} 
              className="w-full justify-start"
              onClick={() => setCurrentView('home')}
            >
              <Home className="mr-2 h-4 w-4" />
              Home
            </Button>
            <Button 
              variant={currentView === 'textbooks' ? 'secondary' : 'ghost'} 
              className="w-full justify-start"
              onClick={() => setCurrentView('textbooks')}
            >
              <BookOpen className="mr-2 h-4 w-4" />
              Textbooks
            </Button>
            <Button 
              variant={currentView === 'tuition' ? 'secondary' : 'ghost'} 
              className="w-full justify-start"
              onClick={() => setCurrentView('tuition')}
            >
              <GraduationCap className="mr-2 h-4 w-4" />
              Tuition
            </Button>
            <Button 
              variant={currentView === 'exams' ? 'secondary' : 'ghost'} 
              className="w-full justify-start"
              onClick={() => setCurrentView('exams')}
            >
              <BookMarked className="mr-2 h-4 w-4" />
              Exams
            </Button>
            <Button 
              variant={currentView === 'planner' ? 'secondary' : 'ghost'} 
              className="w-full justify-start"
              onClick={() => setCurrentView('planner')}
            >
              <Calendar className="mr-2 h-4 w-4" />
              Planner
            </Button>
          </nav>

          {selectedBook && (
            <div className="mt-6 p-3 bg-muted rounded-lg">
              <h3 className="text-xs font-semibold mb-2 text-muted-foreground">CURRENT BOOK</h3>
              <p className="text-sm font-medium">{selectedBook.title}</p>
              <Badge variant="outline" className="mt-2 text-xs bg-yellow-50 text-yellow-700 border-yellow-300">
                Mock Content
              </Badge>
            </div>
          )}

          <div className="mt-6 p-3 bg-blue-50 rounded-lg border border-blue-200">
            <h3 className="text-xs font-semibold mb-1 text-blue-900">Try asking:</h3>
            <ul className="text-xs space-y-1 text-blue-700">
              <li>• "Explain Chapter 3"</li>
              <li>• "Ex 3.2 Q3"</li>
              <li>• "What are monsoons?"</li>
            </ul>
          </div>
        </aside>

        {/* Center Chat Area */}
        <main className={`flex-1 flex flex-col ${canvasData ? 'lg:w-1/2' : ''}`}>
          {currentView === 'home' && (
            <HomeDashboard student={student} onNavigate={(view) => setCurrentView(view)} />
          )}
          {currentView === 'textbooks' && (
            <ChatInterface 
              onResponse={handleChatResponse}
              context={getContext()}
            />
          )}
          {currentView === 'tuition' && (
            <div className="p-6">
              <h2 className="text-2xl font-bold mb-4">Tuition Arena</h2>
              <ChatInterface onResponse={() => {}} context={getContext()} />
            </div>
          )}
          {currentView === 'exams' && (
            <div className="p-6 overflow-y-auto">
              <h2 className="text-2xl font-bold mb-4">Exams & Practice</h2>
              <Card className="mb-4">
                <CardContent className="p-4">
                  <p className="font-semibold">Math Unit Test - 5 days left</p>
                  <p className="text-sm text-muted-foreground">Chapters 1-5</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="font-semibold">Science Practical - 12 days left</p>
                  <p className="text-sm text-muted-foreground">Lab Assessment</p>
                </CardContent>
              </Card>
            </div>
          )}
          {currentView === 'planner' && (
            <div className="p-6 overflow-y-auto">
              <h2 className="text-2xl font-bold mb-4">Study Planner</h2>
              <Card className="mb-4">
                <CardContent className="p-4">
                  <p className="font-semibold">Today's Schedule</p>
                  <div className="mt-3 space-y-2">
                    <div className="p-2 bg-blue-50 rounded">4:00 PM - Math Tuition</div>
                    <div className="p-2 bg-green-50 rounded">6:00 PM - Science Study</div>
                    <div className="p-2 bg-purple-50 rounded">8:00 PM - Geography Revision</div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </main>

        {/* Right Canvas (Dynamic) */}
        {canvasData && (
          <aside className="w-1/2 border-l bg-card">
            <RightCanvas 
              type={canvasData.type}
              data={canvasData.data}
              onClose={() => setCanvasData(null)}
            />
          </aside>
        )}
      </div>
    </div>
  );
}