import React, { useState, useRef, useEffect } from 'react';
import { GameType, Source } from '../types';
import { BrainCircuitIcon, ClipboardListIcon, MessageSquareQuoteIcon, FileSignatureIcon, TableIcon, PlusIcon, TrashIcon, UploadIcon, SparklesIcon, FileIcon, EyeIcon, EyeOffIcon } from './IconComponents';
import { generateStudyMaterial } from '../services/geminiService';
import LoadingSpinner from './LoadingSpinner';
// @ts-ignore
import * as pdfjsLib from 'pdfjs-dist';
import { createWorker } from 'tesseract.js';

// Set worker source for PDF.js
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://esm.sh/pdfjs-dist@4.0.379/build/pdf.worker.min.mjs`;

interface GameSelectionProps {
  sources: Source[];
  onAddSource: (source: Source) => void;
  onToggleSource: (id: string) => void;
  onRemoveSource: (id: string) => void;
  onUpdateSource: (id: string, newContent: string) => void;
  onStartGame: (gameType: GameType) => void;
  isLoading: boolean;
  error: string | null;
  clearError: () => void;
  itemCount: number;
  setItemCount: (count: number) => void;
  strictness: 'Strict' | 'Medium' | 'Lenient';
  setStrictness: (strictness: 'Strict' | 'Medium' | 'Lenient') => void;
  duration: number;
  setDuration: (duration: number) => void;
  subject: 'biology' | 'chemistry' | 'physics';
}

const GameButton: React.FC<{
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  disabled: boolean;
}> = ({ label, icon, onClick, disabled }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className="flex flex-col items-center justify-center p-4 bg-slate-700 hover:bg-sky-600 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 space-y-2 w-36 h-36"
    aria-label={`Start ${label} game`}
  >
    {icon}
    <span className="font-semibold text-center">{label}</span>
  </button>
);


const GameSelection: React.FC<GameSelectionProps> = ({
  sources,
  onAddSource,
  onToggleSource,
  onRemoveSource,
  onUpdateSource,
  onStartGame,
  isLoading,
  error,
  clearError,
  itemCount,
  setItemCount,
  strictness,
  setStrictness,
  duration,
  setDuration,
  subject
}) => {
  const [isAddSourceOpen, setIsAddSourceOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'manual' | 'ai' | 'file'>('manual');
  
  // Modal State
  const [newSourceTitle, setNewSourceTitle] = useState('');
  const [newSourceContent, setNewSourceContent] = useState('');
  const [aiTopic, setAiTopic] = useState('');
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [processingStatus, setProcessingStatus] = useState("Processing File...");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [previewSourceId, setPreviewSourceId] = useState<string | null>(null);

  const handleAddSource = () => {
      if (!newSourceTitle.trim() || !newSourceContent.trim()) return;
      
      const newSource: Source = {
          id: Date.now().toString(),
          title: newSourceTitle,
          content: newSourceContent,
          enabled: true,
          type: activeTab
      };
      onAddSource(newSource);
      resetModal();
  };

  const resetModal = () => {
      setNewSourceTitle('');
      setNewSourceContent('');
      setAiTopic('');
      setIsGeneratingAi(false);
      setIsProcessingFile(false);
      setIsAddSourceOpen(false);
      setProcessingStatus("Processing File...");
      if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAiGenerate = async () => {
      if (!aiTopic.trim()) return;
      setIsGeneratingAi(true);
      try {
          const content = await generateStudyMaterial(aiTopic);
          setNewSourceContent(content);
          setNewSourceTitle(aiTopic); // Default title
      } catch (e) {
          console.error(e);
          alert("Failed to generate content.");
      } finally {
          setIsGeneratingAi(false);
      }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      setIsProcessingFile(true);
      setProcessingStatus("Reading file...");
      setNewSourceContent('');
      setNewSourceTitle(file.name);

      try {
        if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
            const arrayBuffer = await file.arrayBuffer();
            const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
            const pdf = await loadingTask.promise;
            
            let fullText = '';
            let useOCR = false;

            setProcessingStatus("Analyzing PDF structure...");

            // Heuristic check: Try to extract text from the first page
            // If it returns no items, it's likely a scan.
            if (pdf.numPages > 0) {
                const page1 = await pdf.getPage(1);
                const textContent = await page1.getTextContent();
                if (textContent.items.length < 5) { // Very few text items suggests an image
                    useOCR = true;
                }
            }

            if (!useOCR) {
                setProcessingStatus("Extracting text...");
                for (let i = 1; i <= pdf.numPages; i++) {
                    const page = await pdf.getPage(i);
                    const textContent = await page.getTextContent();
                    // @ts-ignore
                    const pageText = textContent.items.map((item: any) => item.str).join(' ');
                    fullText += pageText + '\n\n';
                }

                // Fallback: If text extraction resulted in empty string, force OCR
                if (fullText.replace(/\s/g, '').length < 50 && pdf.numPages > 0) {
                    useOCR = true;
                    fullText = ''; // Reset
                }
            }
            
            if (useOCR) {
                setProcessingStatus("Scanned PDF detected. Initializing OCR (this may take time)...");
                const worker = await createWorker('eng');
                
                for (let i = 1; i <= pdf.numPages; i++) {
                    setProcessingStatus(`Scanning page ${i} of ${pdf.numPages}...`);
                    const page = await pdf.getPage(i);
                    
                    // Render page to canvas for OCR
                    const viewport = page.getViewport({ scale: 2.0 }); // Scale up for better recognition
                    const canvas = document.createElement('canvas');
                    const context = canvas.getContext('2d');
                    if (context) {
                        canvas.height = viewport.height;
                        canvas.width = viewport.width;

                        await page.render({ canvasContext: context, viewport: viewport } as any).promise;
                        
                        const { data: { text } } = await worker.recognize(canvas);
                        fullText += text + '\n\n';
                    }
                }
                await worker.terminate();
            }

            if (!fullText.trim()) {
                alert("Could not extract any text. The document might be blank or too blurry.");
            }
            setNewSourceContent(fullText);

        } else {
            // Text based files
            const reader = new FileReader();
            reader.onload = (event) => {
                const text = event.target?.result as string;
                setNewSourceContent(text);
            };
            reader.readAsText(file);
        }
      } catch (error) {
          console.error("Error reading file:", error);
          alert("Failed to process file. Please try a different file.");
      } finally {
          setIsProcessingFile(false);
      }
  };

  return (
    <div className="flex flex-col items-center justify-center space-y-6 w-full animate-fade-in max-w-4xl mx-auto">
      
      {/* --- SOURCES SECTION --- */}
      <div className="w-full bg-slate-800 rounded-xl p-6 shadow-lg border border-slate-700">
          <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-sky-400 flex items-center gap-2">
                  <BrainCircuitIcon /> Study Sources
              </h2>
              <button 
                  onClick={() => setIsAddSourceOpen(true)}
                  className="px-4 py-2 bg-green-600 hover:bg-green-500 rounded-lg flex items-center gap-2 text-sm font-semibold transition-colors"
              >
                  <PlusIcon /> Add Source
              </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sources.map(source => (
                  <div key={source.id} className={`p-4 rounded-lg border flex flex-col justify-between h-32 transition-colors ${source.enabled ? 'bg-slate-700 border-sky-500/50' : 'bg-slate-900 border-slate-700 opacity-75'}`}>
                      <div className="flex justify-between items-start">
                          <div className="flex items-center gap-2">
                              <input 
                                  type="checkbox" 
                                  checked={source.enabled} 
                                  onChange={() => onToggleSource(source.id)}
                                  className="w-5 h-5 rounded border-slate-500 text-sky-600 focus:ring-sky-500 bg-slate-800"
                              />
                              <div className="flex flex-col">
                                  <span className="font-semibold truncate max-w-[150px] sm:max-w-[200px]" title={source.title}>{source.title}</span>
                                  <span className="text-xs text-slate-400 uppercase tracking-wider">{source.type}</span>
                              </div>
                          </div>
                          <div className="flex gap-2">
                              <button 
                                  onClick={() => setPreviewSourceId(source.id === previewSourceId ? null : source.id)}
                                  className="text-slate-400 hover:text-sky-400 transition-colors"
                                  title="View Content"
                              >
                                  {source.id === previewSourceId ? <EyeOffIcon /> : <EyeIcon />}
                              </button>
                              {source.type !== 'preset' && (
                                  <button 
                                      onClick={() => onRemoveSource(source.id)}
                                      className="text-slate-400 hover:text-red-400 transition-colors"
                                      title="Remove Source"
                                  >
                                      <TrashIcon />
                                  </button>
                              )}
                          </div>
                      </div>
                      
                      {previewSourceId === source.id && (
                          <div className="mt-2 text-xs text-slate-300 bg-slate-800 p-2 rounded h-full overflow-y-auto">
                              {source.content.slice(0, 150)}...
                          </div>
                      )}
                  </div>
              ))}
          </div>
          {sources.filter(s => s.enabled).length === 0 && (
               <p className="text-red-400 text-sm mt-4 text-center">Please enable at least one source to play.</p>
          )}
      </div>

     {/* --- ADD SOURCE MODAL --- */}
     {isAddSourceOpen && (
         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={resetModal}>
             <div className="bg-slate-800 rounded-lg w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
                 <div className="p-6 border-b border-slate-700">
                     <h3 className="text-2xl font-bold text-white">Add Study Material</h3>
                     <div className="flex gap-4 mt-6">
                         <button 
                            onClick={() => setActiveTab('manual')}
                            className={`pb-2 px-1 text-sm font-medium transition-colors border-b-2 ${activeTab === 'manual' ? 'border-sky-500 text-sky-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
                         >
                            Manual Entry
                         </button>
                         <button 
                            onClick={() => setActiveTab('ai')}
                            className={`pb-2 px-1 text-sm font-medium transition-colors border-b-2 ${activeTab === 'ai' ? 'border-purple-500 text-purple-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
                         >
                            AI Generate
                         </button>
                         <button 
                            onClick={() => setActiveTab('file')}
                            className={`pb-2 px-1 text-sm font-medium transition-colors border-b-2 ${activeTab === 'file' ? 'border-green-500 text-green-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
                         >
                            Upload File
                         </button>
                     </div>
                 </div>
                 
                 <div className="p-6 overflow-y-auto flex-grow">
                     {activeTab === 'manual' && (
                         <div className="space-y-4">
                             <div>
                                 <label className="block text-sm font-medium text-slate-300 mb-1">Title</label>
                                 <input 
                                    type="text" 
                                    value={newSourceTitle} 
                                    onChange={e => setNewSourceTitle(e.target.value)}
                                    placeholder="e.g., Chapter 1 Notes"
                                    className="w-full bg-slate-900 border border-slate-600 rounded p-2 focus:ring-sky-500 focus:border-sky-500"
                                 />
                             </div>
                             <div>
                                 <label className="block text-sm font-medium text-slate-300 mb-1">Content</label>
                                 <textarea 
                                    value={newSourceContent}
                                    onChange={e => setNewSourceContent(e.target.value)}
                                    placeholder="Paste your study notes here..."
                                    className="w-full h-48 bg-slate-900 border border-slate-600 rounded p-2 focus:ring-sky-500 focus:border-sky-500 resize-none"
                                 />
                             </div>
                         </div>
                     )}

                    {activeTab === 'ai' && (
                         <div className="space-y-4">
                             <div className="bg-purple-900/20 p-4 rounded-lg border border-purple-500/30 mb-4">
                                 <p className="text-sm text-purple-200 flex gap-2"><SparklesIcon /> Enter a topic and AI will write a study guide for you.</p>
                             </div>
                             <div>
                                 <label className="block text-sm font-medium text-slate-300 mb-1">Topic</label>
                                 <div className="flex gap-2">
                                     <input 
                                        type="text" 
                                        value={aiTopic} 
                                        onChange={e => setAiTopic(e.target.value)}
                                        placeholder="e.g., Quantum Mechanics, The French Revolution..."
                                        className="flex-grow bg-slate-900 border border-slate-600 rounded p-2 focus:ring-purple-500 focus:border-purple-500"
                                        onKeyDown={e => e.key === 'Enter' && handleAiGenerate()}
                                     />
                                     <button 
                                        onClick={handleAiGenerate}
                                        disabled={isGeneratingAi || !aiTopic.trim()}
                                        className="px-4 py-2 bg-purple-600 hover:bg-purple-500 rounded font-semibold disabled:opacity-50"
                                     >
                                         {isGeneratingAi ? 'Generating...' : 'Generate'}
                                     </button>
                                 </div>
                             </div>
                             {newSourceContent && (
                                 <div className="animate-fade-in">
                                     <label className="block text-sm font-medium text-slate-300 mb-1">Generated Content (Editable)</label>
                                     <textarea 
                                        value={newSourceContent}
                                        onChange={e => setNewSourceContent(e.target.value)}
                                        className="w-full h-48 bg-slate-900 border border-slate-600 rounded p-2 focus:ring-purple-500 focus:border-purple-500 resize-none"
                                     />
                                 </div>
                             )}
                         </div>
                     )}

                    {activeTab === 'file' && (
                         <div className="space-y-4">
                              <div className="bg-green-900/20 p-4 rounded-lg border border-green-500/30 mb-4">
                                 <p className="text-sm text-green-200 flex gap-2"><UploadIcon /> Upload text files (.txt, .md, .json) or PDF (.pdf) documents.</p>
                                 <p className="text-xs text-green-300 mt-1">* Supports standard text PDFs and scanned image PDFs (via OCR).</p>
                             </div>
                             <div className="border-2 border-dashed border-slate-600 rounded-lg p-8 flex flex-col items-center justify-center bg-slate-900 hover:bg-slate-800 transition-colors cursor-pointer" onClick={() => !isProcessingFile && fileInputRef.current?.click()}>
                                 {isProcessingFile ? <LoadingSpinner message={processingStatus} /> : (
                                     <>
                                        <FileIcon />
                                        <p className="mt-2 text-slate-400">Click to upload file</p>
                                     </>
                                 )}
                                 <input 
                                    type="file" 
                                    ref={fileInputRef}
                                    className="hidden" 
                                    accept=".txt,.md,.json,.pdf"
                                    onChange={handleFileUpload}
                                    disabled={isProcessingFile}
                                 />
                             </div>
                              {newSourceContent && !isProcessingFile && (
                                 <div className="animate-fade-in">
                                     <label className="block text-sm font-medium text-slate-300 mb-1">File Content Preview (Editable)</label>
                                      <input 
                                        type="text" 
                                        value={newSourceTitle} 
                                        onChange={e => setNewSourceTitle(e.target.value)}
                                        className="w-full bg-slate-900 border border-slate-600 rounded p-2 mb-2 focus:ring-green-500 focus:border-green-500"
                                        placeholder="File Name"
                                     />
                                     <textarea 
                                        value={newSourceContent}
                                        onChange={e => setNewSourceContent(e.target.value)}
                                        className="w-full h-40 bg-slate-900 border border-slate-600 rounded p-2 focus:ring-green-500 focus:border-green-500 resize-none"
                                     />
                                 </div>
                             )}
                         </div>
                     )}
                 </div>

                 <div className="p-6 border-t border-slate-700 flex justify-end gap-3">
                      <button onClick={resetModal} className="px-4 py-2 text-slate-300 hover:bg-slate-700 rounded-lg transition-colors">Cancel</button>
                      <button 
                        onClick={handleAddSource}
                        disabled={!newSourceContent.trim() || !newSourceTitle.trim() || isProcessingFile}
                        className="px-6 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-lg transition-colors disabled:opacity-50"
                      >
                          Add Material
                      </button>
                  </div>
             </div>
         </div>
     )}

      {error && <p className="text-red-400 mt-2 text-sm text-center font-bold bg-red-900/30 p-2 rounded">{error}</p>}
      

      {/* --- GAME CUSTOMIZATION --- */}
      <div className="w-full bg-slate-900/50 p-4 rounded-lg space-y-4 border border-slate-700">
        <div className="w-full">
            <label htmlFor="itemCount" className="block text-center font-semibold mb-2 text-slate-300">Number of Questions/Items: {itemCount}</label>
            <input 
                id="itemCount"
                type="range" 
                min="3" 
                max="50" 
                value={itemCount}
                onChange={(e) => setItemCount(Number(e.target.value))}
                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                disabled={isLoading}
            />
        </div>
        <div className="border-t border-slate-700 pt-4">
            <h3 className="text-center font-semibold mb-2 text-slate-300">Written Test Options</h3>
            <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
                <div className="flex items-center gap-2">
                    <label htmlFor="duration" className="font-medium">Duration (min):</label>
                    <input type="number" id="duration" min="1" max="60" value={duration} onChange={(e) => setDuration(Number(e.target.value))} className="w-20 bg-slate-700 border border-slate-600 rounded-md p-1 text-center" disabled={isLoading}/>
                </div>
                <fieldset className="flex items-center gap-4">
                    <legend className="sr-only">Grading Strictness</legend>
                    {(['Strict', 'Medium', 'Lenient'] as const).map(level => (
                        <div key={level}>
                            <input type="radio" id={level} name="strictness" value={level} checked={strictness === level} onChange={() => setStrictness(level)} className="sr-only peer" disabled={isLoading}/>
                            <label htmlFor={level} className="px-3 py-1 border-2 border-slate-600 rounded-full cursor-pointer peer-checked:bg-sky-600 peer-checked:border-sky-500 transition-colors">{level}</label>
                        </div>
                    ))}
                </fieldset>
            </div>
        </div>
      </div>


      {/* --- GAME BUTTONS --- */}
      <div className="w-full text-center">
        <h2 className="text-xl font-bold mb-4 text-slate-200">Start a Game</h2>
        <div className="flex flex-wrap justify-center gap-4">
          <GameButton
            label="Quiz"
            icon={<BrainCircuitIcon />}
            onClick={() => onStartGame(GameType.Quiz)}
            disabled={isLoading || sources.filter(s => s.enabled).length === 0}
          />
          <GameButton
            label="Flashcards"
            icon={<ClipboardListIcon />}
            onClick={() => onStartGame(GameType.Flashcards)}
            disabled={isLoading || sources.filter(s => s.enabled).length === 0}
          />
          <GameButton
            label="Fill in the Blanks"
            icon={<MessageSquareQuoteIcon />}
            onClick={() => onStartGame(GameType.FillInTheBlanks)}
            disabled={isLoading || sources.filter(s => s.enabled).length === 0}
          />
          <GameButton
            label="Written Test"
            icon={<FileSignatureIcon />}
            onClick={() => onStartGame(GameType.WrittenTest)}
            disabled={isLoading || sources.filter(s => s.enabled).length === 0}
          />
           {subject === 'chemistry' && (
             <GameButton
                label="Valency Table"
                icon={<TableIcon />}
                onClick={() => onStartGame(GameType.ValencyTable)}
                disabled={isLoading}
             />
          )}
        </div>
      </div>
    </div>
  );
};

export default GameSelection;