#!/usr/bin/env python3
import sys
import json
import os
import asyncio
from emergentintegrations.llm.chat import LlmChat, UserMessage

async def generate_response(message, system_message, session_id):
    try:
        api_key = os.getenv('EMERGENT_LLM_KEY', 'sk-emergent-525B77aA0322eFcEb5')
        
        chat = LlmChat(
            api_key=api_key,
            session_id=session_id,
            system_message=system_message
        ).with_model('openai', 'gpt-4o-mini')
        
        user_message = UserMessage(text=message)
        response = await chat.send_message(user_message)
        
        return {'success': True, 'response': response}
    except Exception as e:
        return {'success': False, 'error': str(e)}

if __name__ == '__main__':
    # Read JSON input from stdin
    input_data = json.loads(sys.stdin.read())
    
    message = input_data.get('message')
    system_message = input_data.get('system_message', 'You are a helpful AI tutor.')
    session_id = input_data.get('session_id', 'default')
    
    result = asyncio.run(generate_response(message, system_message, session_id))
    print(json.dumps(result))