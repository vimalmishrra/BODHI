import { getDb } from './mongodb';
import { v4 as uuidv4 } from 'uuid';

export async function seedMockData() {
  try {
    const db = await getDb();
    
    // Check if already seeded
    const existingBoards = await db.collection('boards').countDocuments();
    if (existingBoards > 0) {
      console.log('Mock data already seeded');
      return { success: true, message: 'Already seeded' };
    }
    
    console.log('Starting mock data seeding...');
    
    // Create boards
    const boards = [
      { id: uuidv4(), code: 'ICSE', name: 'Indian Certificate of Secondary Education' },
      { id: uuidv4(), code: 'CBSE', name: 'Central Board of Secondary Education' }
    ];
    await db.collection('boards').insertMany(boards);
    
    // Create subjects
    const subjects = [
      { id: uuidv4(), code: 'MATH', name: 'Mathematics', language: 'English' },
      { id: uuidv4(), code: 'SCI', name: 'Science', language: 'English' },
      { id: uuidv4(), code: 'GEO', name: 'Geography', language: 'English' },
      { id: uuidv4(), code: 'ENG', name: 'English', language: 'English' }
    ];
    await db.collection('subjects').insertMany(subjects);
    
    // Create mock books for each board and subject (Std 6-12)
    const books = [];
    for (const board of boards) {
      for (const subject of subjects) {
        for (let classGrade = 6; classGrade <= 12; classGrade++) {
          books.push({
            id: uuidv4(),
            board_id: board.id,
            subject_id: subject.id,
            class_grade: classGrade,
            title: `${subject.name} Class ${classGrade} (${board.code})`,
            author: 'Mock Author',
            publisher: 'Mock Publisher',
            year: 2024,
            language: 'English',
            status: 'approved',
            provenance: 'mock'
          });
        }
      }
    }
    await db.collection('books').insertMany(books);
    
    // Create chapters, exercises, and questions for each book
    for (const book of books) {
      // 3 chapters per book
      for (let chNum = 1; chNum <= 3; chNum++) {
        const chapterId = uuidv4();
        const chapter = {
          id: chapterId,
          book_id: book.id,
          number: chNum,
          title: `Chapter ${chNum}: ${getMockChapterTitle(book.subject_id, chNum)}`,
          slug: `chapter-${chNum}`
        };
        await db.collection('chapters').insertOne(chapter);
        
        // Add textbook content for this chapter
        const content = {
          id: uuidv4(),
          book_id: book.id,
          chapter_id: chapterId,
          chapter_number: chNum,
          chapter_title: chapter.title,
          section_ref: `Section ${chNum}.1`,
          content: getMockChapterContent(book.subject_id, chNum),
          board_id: book.board_id,
          subject_id: book.subject_id,
          class_grade: book.class_grade,
          book_title: book.title,
          provenance: 'mock'
        };
        await db.collection('textbook_content').insertOne(content);
        
        // 3 exercises per chapter
        for (let exNum = 1; exNum <= 3; exNum++) {
          const exerciseId = uuidv4();
          const exercise = {
            id: exerciseId,
            chapter_id: chapterId,
            number: exNum,
            title: `Exercise ${chNum}.${exNum}`
          };
          await db.collection('exercises').insertOne(exercise);
          
          // 6 questions per exercise
          for (let qNum = 1; qNum <= 6; qNum++) {
            const question = {
              id: uuidv4(),
              exercise_id: exerciseId,
              chapter_id: chapterId,
              chapter_number: chNum,
              exercise_number: exNum,
              question_number: qNum,
              question_text: getMockQuestion(book.subject_id, chNum, exNum, qNum),
              answer: getMockAnswer(book.subject_id, chNum, exNum, qNum),
              question_type: 'short',
              board_id: book.board_id,
              subject_id: book.subject_id,
              provenance: 'mock'
            };
            await db.collection('questions').insertOne(question);
          }
        }
      }
    }
    
    // Create text indexes for search
    await db.collection('textbook_content').createIndex({ content: 'text', chapter_title: 'text' });
    await db.collection('questions').createIndex({ question_text: 'text' });
    
    console.log('Mock data seeding completed!');
    return { success: true, message: 'Mock data seeded successfully' };
  } catch (error) {
    console.error('Error seeding mock data:', error);
    throw error;
  }
}

function getMockChapterTitle(subjectId, chNum) {
  const titles = {
    'MATH': ['Introduction to Algebra', 'Geometry Basics', 'Trigonometry Fundamentals'],
    'SCI': ['Living Organisms', 'Matter and Energy', 'Forces and Motion'],
    'GEO': ['The Earth and Its Features', 'Climate and Weather', 'Natural Resources'],
    'ENG': ['Grammar Essentials', 'Comprehension Skills', 'Creative Writing']
  };
  return titles[subjectId]?.[chNum - 1] || `Topic ${chNum}`;
}

function getMockChapterContent(subjectId, chNum) {
  const content = {
    'GEO': [
      'Geography is the study of Earth\'s landscapes, environments, and the relationships between people and their environments. Chapter 1 introduces fundamental concepts including physical geography (landforms, climate, vegetation) and human geography (population, culture, urbanization). Key topics include: understanding maps and their components, latitude and longitude, different types of maps (physical, political, thematic), and basic geographical tools.',
      'Climate refers to the long-term weather patterns in a region, while weather describes short-term atmospheric conditions. This chapter explores monsoons - seasonal wind patterns that bring heavy rainfall to South Asia. The Indian monsoon is crucial for agriculture, arriving typically in June and lasting until September. Factors affecting climate include latitude, altitude, distance from sea, and ocean currents.',
      'Natural resources are materials found in nature that are valuable to humans. They are classified as renewable (can be replenished naturally like water, forests, solar energy) and non-renewable (limited supply like coal, petroleum, minerals). Conservation is essential because many resources are being depleted faster than they can be renewed. This chapter discusses sustainable use of resources.'
    ],
    'MATH': [
      'Algebra is a branch of mathematics dealing with symbols and rules for manipulating those symbols. In this chapter, we learn about variables (letters representing unknown values), constants (fixed values), and algebraic expressions (combinations of variables and constants). Basic operations include addition, subtraction, multiplication, and division of algebraic terms.',
      'Geometry studies shapes, sizes, and properties of space. Fundamental concepts include points (locations in space), lines (infinite straight paths), angles (formed by two rays), and planes (flat surfaces). We explore different types of angles (acute, obtuse, right) and learn about parallel and perpendicular lines.',
      'Trigonometry is the study of relationships between angles and sides of triangles. The three basic trigonometric ratios are sine (opposite/hypotenuse), cosine (adjacent/hypotenuse), and tangent (opposite/adjacent). These ratios help us solve problems involving right-angled triangles.'
    ]
  };
  return content[subjectId]?.[chNum - 1] || `This is the content for chapter ${chNum}. It contains detailed explanations, examples, and key concepts that students need to understand.`;
}

function getMockQuestion(subjectId, chNum, exNum, qNum) {
  if (subjectId === 'GEO' && chNum === 3 && exNum === 2 && qNum === 3) {
    return 'What are natural resources? Classify them into renewable and non-renewable with examples.';
  }
  return `Question ${qNum}: Solve the problem related to ${getMockChapterTitle(subjectId, chNum)}.`;
}

function getMockAnswer(subjectId, chNum, exNum, qNum) {
  if (subjectId === 'GEO' && chNum === 3 && exNum === 2 && qNum === 3) {
    return 'Natural resources are materials and substances that occur naturally in the environment and are valuable to humans.\n\nRenewable Resources (can be replenished):\n- Water (through water cycle)\n- Forests (can be replanted)\n- Solar energy (continuous)\n- Wind energy (continuous)\n\nNon-renewable Resources (limited supply):\n- Coal (takes millions of years to form)\n- Petroleum (fossil fuel)\n- Natural gas\n- Minerals like iron, copper';
  }
  return `Answer: The solution involves understanding the concepts from ${getMockChapterTitle(subjectId, chNum)} and applying them correctly. [This is a mock answer - will be replaced when real textbooks are uploaded]`;
}