
import { GoogleGenAI, Type } from "@google/genai";
import { GameType, QuizQuestion, Flashcard, FillInTheBlank, WrittenTestQuestion, JobQuestion, ValencyItem } from '../types';
import { periodicTableData } from '../data/periodicTableData';

const getAi = () => {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
        throw new Error("API_KEY environment variable not set");
    }
    return new GoogleGenAI({ apiKey });
}

const quizSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      question: { type: Type.STRING },
      options: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
      correctAnswer: { type: Type.STRING },
    },
    required: ['question', 'options', 'correctAnswer'],
  },
};

const singleQuizSchema = {
    type: Type.OBJECT,
    properties: {
      question: { type: Type.STRING },
      options: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
      correctAnswer: { type: Type.STRING },
    },
    required: ['question', 'options', 'correctAnswer'],
};

const flashcardSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      term: { type: Type.STRING },
      definition: { type: Type.STRING },
    },
    required: ['term', 'definition'],
  },
};

const fillInTheBlanksSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      sentence: { type: Type.STRING, description: "A sentence with a blank represented by '___'." },
      answer: { type: Type.STRING, description: "The word that fills the blank." },
    },
    required: ['sentence', 'answer'],
  },
};

const writtenTestSchema = {
    type: Type.ARRAY,
    items: {
        type: Type.OBJECT,
        properties: {
            question: { type: Type.STRING, description: "An open-ended question that requires a written answer." },
            answer: { type: Type.STRING, description: "An ideal, detailed answer to the question." },
        },
        required: ['question', 'answer'],
    },
};

const singleWrittenTestSchema = {
    type: Type.OBJECT,
    properties: {
        question: { type: Type.STRING, description: "An open-ended question that requires a written answer." },
        answer: { type: Type.STRING, description: "An ideal, detailed answer to the question." },
    },
    required: ['question', 'answer'],
};

const getPromptAndSchema = (userContent: string, gameType: GameType, itemCount: number) => {
  switch (gameType) {
    case GameType.Quiz:
      return {
        prompt: `Based on the following content, generate a ${itemCount}-question multiple-choice quiz. Each question must have exactly 4 options, one of which is correct. Ensure the correctAnswer exactly matches one of the provided options. Content: "${userContent}"`,
        schema: quizSchema,
      };
    case GameType.Flashcards:
      return {
        prompt: `Based on the following content, generate ${itemCount} flashcards. Each flashcard should have a key term and its definition. Content: "${userContent}"`,
        schema: flashcardSchema,
      };
    case GameType.FillInTheBlanks:
      return {
        prompt: `Based on the following content, generate ${itemCount} fill-in-the-blank sentences. Each item must include the sentence with a blank represented by '___' and the correct word for the blank. Content: "${userContent}"`,
        schema: fillInTheBlanksSchema,
      };
    case GameType.WrittenTest:
        return {
            prompt: `Based on the following content, generate ${itemCount} open-ended questions that require a written answer. For each question, provide an ideal, detailed answer. Content: "${userContent}"`,
            schema: writtenTestSchema,
        };
    default:
      throw new Error('Invalid game type');
  }
};

export const generateGameData = async (
  userContent: string,
  gameType: GameType,
  itemCount: number
): Promise<Array<QuizQuestion | Flashcard | FillInTheBlank | WrittenTestQuestion | ValencyItem>> => {
  if (gameType === GameType.ValencyTable) {
    const valencyData: ValencyItem[] = periodicTableData
      .filter(el => el.valencies.length > 0 && !(el.valencies.length === 1 && el.valencies[0] === 0)) // Filter out noble gases
      .map(el => ({
        elementName: el.name,
        symbol: el.symbol,
        correctValencies: el.valencies.sort((a, b) => a - b),
      }));
    
    const shuffled = valencyData.sort(() => 0.5 - Math.random());
    return shuffled.slice(0, itemCount);
  }
  
  try {
    const ai = getAi();
    const { prompt, schema } = getPromptAndSchema(userContent, gameType, itemCount);

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: schema,
      },
    });

    const jsonString = response.text.trim();
    const data = JSON.parse(jsonString);
    
    if (!Array.isArray(data)) {
        console.error("API did not return an array:", data);
        return [];
    }
    
    return data;
  } catch (error) {
    console.error(`Error generating ${gameType} data:`, error);
    throw new Error(`Failed to generate content for ${gameType}.`);
  }
};

const gradingSchema = {
    type: Type.OBJECT,
    properties: {
        isCorrect: { type: Type.BOOLEAN },
        feedback: { type: Type.STRING, description: "A brief explanation for why the answer is correct or incorrect." }
    },
    required: ['isCorrect', 'feedback']
};

export const gradeWrittenAnswer = async (
    question: string,
    expectedAnswer: string,
    userAnswer: string,
    strictness: 'Strict' | 'Medium' | 'Lenient'
): Promise<{ isCorrect: boolean; feedback: string; }> => {
    if (strictness === 'Strict') {
        const isCorrect = userAnswer.trim().toLowerCase() === expectedAnswer.trim().toLowerCase();
        return {
            isCorrect,
            feedback: isCorrect ? 'Correct!' : `The expected answer was: "${expectedAnswer}"`
        };
    }

    try {
        const ai = getAi();
        const prompt = `You are an AI marker. Evaluate if the user's answer is correct for the given question.
        Question: "${question}"
        Ideal Answer: "${expectedAnswer}"
        User's Answer: "${userAnswer}"
        Based on a "${strictness}" marking scheme, determine if the user's answer is correct. Provide a brief feedback explanation for your decision. Respond ONLY in the requested JSON format.`;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: 'application/json',
                responseSchema: gradingSchema,
            },
        });
        
        const jsonString = response.text.trim();
        const result = JSON.parse(jsonString);

        return {
            isCorrect: result.isCorrect,
            feedback: result.feedback
        };
    } catch (error) {
        console.error('Error grading written answer:', error);
        return {
            isCorrect: false,
            feedback: "Sorry, an error occurred while grading this answer. Please try again."
        }
    }
};

export const generateSingleQuestion = async (
    userContent: string,
    questionType: GameType.Quiz | GameType.WrittenTest | GameType.Essay
): Promise<JobQuestion> => {
    try {
        const ai = getAi();
        let prompt, schema, type;

        if (questionType === GameType.Quiz) {
            prompt = `Based on the following content, generate a single multiple-choice quiz question. The question must have exactly 4 options, one of which is correct. Ensure the correctAnswer exactly matches one of the provided options. Content: "${userContent}"`;
            schema = singleQuizSchema;
            type = GameType.Quiz;
        } else if (questionType === GameType.WrittenTest) {
            prompt = `Based on the following content, generate a single open-ended question that can be answered in a single sentence. Provide an ideal, one-sentence answer for the question. Content: "${userContent}"`;
            schema = singleWrittenTestSchema;
            type = GameType.WrittenTest;
        } else { // Essay
            prompt = `Based on the following content, generate a single open-ended question that requires a detailed, paragraph-long written answer. Provide an ideal, detailed answer for the question. Content: "${userContent}"`;
            schema = singleWrittenTestSchema;
            type = GameType.Essay;
        }


        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: 'application/json',
                responseSchema: schema,
            },
        });
        
        const jsonString = response.text.trim();
        const data = JSON.parse(jsonString);

        return { ...data, type };

    } catch (error) {
        console.error(`Error generating single question:`, error);
        throw new Error(`Failed to generate a single question.`);
    }
};

export const generateStudyMaterial = async (topic: string): Promise<string> => {
  try {
    const ai = getAi();
    const prompt = `Generate a comprehensive study guide about "${topic}". Include key definitions, core concepts, examples, and explanations suitable for a student. Format it clearly with headings.`;
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    
    return response.text;
  } catch (error) {
    console.error("Error generating study material:", error);
    throw new Error("Failed to generate study material.");
  }
}
