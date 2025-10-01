import { getDb } from './mongodb';
import { spawn } from 'child_process';

class AIResolutionService {
  constructor() {
    this.llmKey = process.env.EMERGENT_LLM_KEY || 'sk-emergent-525B77aA0322eFcEb5';
  }

  // Step A: Check for fixed Q&A in database
  async checkFixedQA(query, context) {
    try {
      const db = await getDb();
      
      // Pattern matching for exercise questions: "Ex 3.2 Q3", "Exercise 3.2 Question 3"
      const exercisePattern = /(?:ex|exercise)\s*(\d+)\.(\d+)\s*q(?:uestion)?\s*(\d+)/i;
      const match = query.match(exercisePattern);
      
      if (match) {
        const [, chapterNum, exerciseNum, questionNum] = match;
        
        // Find the question
        const question = await db.collection('questions').findOne({
          chapter_number: parseInt(chapterNum),
          exercise_number: parseInt(exerciseNum),
          question_number: parseInt(questionNum),
          board_id: context.boardId,
          subject_id: context.subjectId
        });
        
        if (question && question.answer) {
          return {
            type: 'fixed_qa',
            answer: question.answer,
            provenance: question.provenance || 'mock',
            source: `Chapter ${chapterNum}, Exercise ${exerciseNum}, Q${questionNum}`,
            question: question.question_text
          };
        }
      }
      
      return null;
    } catch (error) {
      console.error('Error checking fixed Q&A:', error);
      return null;
    }
  }

  // Step B: Vector search (simplified for MVP - using text search)
  async vectorSearch(query, context) {
    try {
      const db = await getDb();
      
      // Simple text search in textbook content
      const content = await db.collection('textbook_content')
        .find({
          board_id: context.boardId,
          subject_id: context.subjectId,
          $text: { $search: query }
        })
        .limit(3)
        .toArray();
      
      if (content.length > 0) {
        return {
          type: 'vector_search',
          results: content.map(c => ({
            text: c.content,
            chapter: c.chapter_title,
            section: c.section_ref,
            book: c.book_title
          }))
        };
      }
      
      return null;
    } catch (error) {
      console.error('Error in vector search:', error);
      return null;
    }
  }

  // Call Python LLM wrapper
  async callLLM(message, systemMessage, sessionId) {
    return new Promise((resolve, reject) => {
      const python = spawn('/root/.venv/bin/python3', ['/app/lib/llm_wrapper.py']);
      
      const input = JSON.stringify({
        message,
        system_message: systemMessage,
        session_id: sessionId
      });
      
      let output = '';
      let error = '';
      
      python.stdout.on('data', (data) => {
        output += data.toString();
      });
      
      python.stderr.on('data', (data) => {
        error += data.toString();
      });
      
      python.on('close', (code) => {
        if (code !== 0) {
          console.error('Python error:', error);
          reject(new Error(`Python process exited with code ${code}: ${error}`));
        } else {
          try {
            const result = JSON.parse(output);
            if (result.success) {
              resolve(result.response);
            } else {
              reject(new Error(result.error));
            }
          } catch (e) {
            reject(new Error(`Failed to parse Python output: ${output}`));
          }
        }
      });
      
      python.stdin.write(input);
      python.stdin.end();
    });
  }

  // Step C: LLM generation with provenance
  async generateWithLLM(query, context, vectorResults = null) {
    try {
      let systemMessage = `You are BODHI, an AI tutor for Indian students (${context.board} board, Class ${context.class}, ${context.subject}). \nProvide clear, concise explanations suitable for the student's grade level. \nIf you're explaining a concept, use simple language and examples.`;
      
      let userPrompt = query;
      
      if (vectorResults) {
        // Include context from textbook
        systemMessage += `\n\nTextbook context:\n${vectorResults.results.map(r => 
          `From ${r.book}, ${r.chapter}: ${r.text.substring(0, 300)}...`
        ).join('\n\n')}`;
      }
      
      const response = await this.callLLM(userPrompt, systemMessage, context.sessionId || `session-${Date.now()}`);
      
      return {
        type: 'llm_generated',
        answer: response,
        provenance: vectorResults ? 'from_book' : 'ai_explanation',
        citations: vectorResults ? vectorResults.results.map(r => `${r.book} - ${r.chapter}`) : []
      };
    } catch (error) {
      console.error('Error generating LLM response:', error);
      throw error;
    }
  }

  // Main resolution method: DB → Vector → LLM
  async resolve(query, context) {
    try {
      // Step A: Check fixed Q&A
      const fixedQA = await this.checkFixedQA(query, context);
      if (fixedQA) {
        return fixedQA;
      }
      
      // Step B: Vector search
      const vectorResults = await this.vectorSearch(query, context);
      
      // Step C: Generate with LLM (with or without vector context)
      const llmResponse = await this.generateWithLLM(query, context, vectorResults);
      
      return llmResponse;
    } catch (error) {
      console.error('Error in AI resolution:', error);
      throw error;
    }
  }

  // Parse query to extract context (chapter, topic, etc.)
  parseQuery(query) {
    const chapterPattern = /chapter\s*(\d+)/i;
    const chapterMatch = query.match(chapterPattern);
    
    return {
      chapterNumber: chapterMatch ? parseInt(chapterMatch[1]) : null,
      query: query
    };
  }
}

export default new AIResolutionService();