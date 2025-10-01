import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import aiService from '@/lib/aiService';
import { seedMockData } from '@/lib/seedMockData';

// Seed mock data
export async function GET(request) {
  const { pathname, searchParams } = new URL(request.url);
  const path = pathname.replace('/api', '');
  
  try {
    // Seed endpoint
    if (path === '/seed') {
      const result = await seedMockData();
      return NextResponse.json(result);
    }
    
    // Get boards
    if (path === '/boards') {
      const db = await getDb();
      const boards = await db.collection('boards').find({}).toArray();
      return NextResponse.json({ boards });
    }
    
    // Get subjects
    if (path === '/subjects') {
      const db = await getDb();
      const subjects = await db.collection('subjects').find({}).toArray();
      return NextResponse.json({ subjects });
    }
    
    // Get books by board and class
    if (path === '/books') {
      const boardId = searchParams.get('boardId');
      const classGrade = searchParams.get('classGrade');
      const subjectId = searchParams.get('subjectId');
      
      const db = await getDb();
      const query = {};
      if (boardId) query.board_id = boardId;
      if (classGrade) query.class_grade = parseInt(classGrade);
      if (subjectId) query.subject_id = subjectId;
      
      const books = await db.collection('books').find(query).toArray();
      return NextResponse.json({ books });
    }
    
    // Get chapters by book
    if (path.startsWith('/books/') && path.endsWith('/chapters')) {
      const bookId = path.split('/')[2];
      const db = await getDb();
      const chapters = await db.collection('chapters').find({ book_id: bookId }).sort({ number: 1 }).toArray();
      return NextResponse.json({ chapters });
    }
    
    // Get textbook content
    if (path === '/textbook-content') {
      const chapterId = searchParams.get('chapterId');
      const db = await getDb();
      const content = await db.collection('textbook_content').findOne({ chapter_id: chapterId });
      return NextResponse.json({ content });
    }
    
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  const { pathname } = new URL(request.url);
  const path = pathname.replace('/api', '');
  
  try {
    // Chat endpoint
    if (path === '/chat') {
      const body = await request.json();
      const { message, context } = body;
      
      if (!message) {
        return NextResponse.json({ error: 'Message is required' }, { status: 400 });
      }
      
      // Default context for student
      const studentContext = {
        boardId: context?.boardId,
        subjectId: context?.subjectId,
        class: context?.class || 10,
        board: context?.board || 'CBSE',
        subject: context?.subject || 'Geography',
        sessionId: context?.sessionId || `session-${Date.now()}`
      };
      
      // Resolve using AI service
      const response = await aiService.resolve(message, studentContext);
      
      return NextResponse.json({ response });
    }
    
    // Create student
    if (path === '/students') {
      const body = await request.json();
      const { name, board, classGrade, role } = body;
      
      const db = await getDb();
      const student = {
        id: require('uuid').v4(),
        name,
        board,
        class_grade: classGrade,
        role: role || 'student',
        created_at: new Date()
      };
      
      await db.collection('students').insertOne(student);
      return NextResponse.json({ student });
    }
    
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}