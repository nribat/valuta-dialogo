/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { 
  Download, 
  FileText, 
  Plus, 
  Trash2, 
  ChevronRight, 
  Layout, 
  User, 
  Calendar,
  CheckCircle2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Define the structure for an evaluation item
interface Criterion {
  id: string;
  inhalt: string;
  bemerkungTemplate?: string;
  maxPunkte: number;
}

interface Template {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  criteria: Criterion[];
}

// Templates based on the provided PDF
const TEMPLATES: Template[] = [
  {
    id: 'test-orale',
    title: 'Parliamo italiano - test orale',
    subtitle: 'Valutazione orale generale',
    description: 'Modello standard per test di conversazione elementare (25 punti max)',
    criteria: [
      { id: '1', inhalt: 'Come ti chiami?', maxPunkte: 1 },
      { id: '2', inhalt: 'Quanti anni hai?', maxPunkte: 1 },
      { id: '3', inhalt: 'Dove abiti? Qual è il tuo indirizzo?', maxPunkte: 2 },
      { id: '4', inhalt: 'Di che nazionalità sei?', maxPunkte: 1 },
      { id: '5', inhalt: 'Che lingue parli?', maxPunkte: 1 },
      { id: '6', inhalt: 'Quali hobby hai?', maxPunkte: 1 },
      { id: '7', inhalt: 'Cosa ti piace fare nel tempo libero?', maxPunkte: 1 },
      { id: '8', inhalt: 'Quante volta alla settimana fai sport?', maxPunkte: 1 },
      { id: '9', inhalt: 'Cosa fai di solito il fine settimana?', maxPunkte: 2 },
      { id: '10', inhalt: 'Cosa mangi a colazione di solito?', maxPunkte: 1 },
      { id: '11', inhalt: 'Che genere di musica ti piace ascoltare?', maxPunkte: 1 },
      { id: '12', inhalt: 'Cosa non ti piace mangiare?', maxPunkte: 1 },
      { id: '13', inhalt: 'A che ora inizia la tua scuola e a che ora finisce?', maxPunkte: 2 },
      { id: '14', inhalt: 'Quando hai italiano e quante ore?', maxPunkte: 2 },
      { id: '15', inhalt: 'A che ora avete la pausa?', maxPunkte: 1 },
      { id: '16', inhalt: 'Mi descrivi la tua giornata-tipo?', maxPunkte: 6 },
      { id: '17', inhalt: 'Come si chiama il tuo/la tua migliore amico/a?', maxPunkte: 1 },
    ]
  },
  {
    id: 'dialogo-lezione-2',
    title: "Beurteilung 'Sprechen' Lezione 2",
    subtitle: 'Uno straniero/una straniera lavora in Italia (Dialogo)',
    description: 'Modello per dialogo situazionale in un bar (24 punti max)',
    criteria: [
      { id: 'd1', inhalt: 'Begrüssung (Du-Form)', bemerkungTemplate: 'Ciao / Salve', maxPunkte: 1 },
      { id: 'd2', inhalt: "Nach dem Befinden fragen (wie geht's?) und antworten", bemerkungTemplate: 'Come stai? Come va? (Individuelle Antwort)', maxPunkte: 2 },
      { id: 'd3', inhalt: 'Sich vorstellen (Vorname) und nach dem Namen fragen', bemerkungTemplate: 'Sono Angelo e tu, come ti chiami? Sono/mi chiamo Lucia.', maxPunkte: 2 },
      { id: 'd4', inhalt: 'Herkunft', bemerkungTemplate: 'Di dove sei? oder Sono inglese e tu? Sono francese e tu?', maxPunkte: 3 },
      { id: 'd5', inhalt: 'Beruf? (Berufsbezeichnung und Arbeitsort, z.B. scuola)', bemerkungTemplate: "Che lavoro fai? oder sono insegnante in un'università e tu, che lavoro fai?", maxPunkte: 3 },
      { id: 'd6', inhalt: 'Alter?', bemerkungTemplate: 'Quanti anni hai? Individuelle Antwort.', maxPunkte: 2 },
      { id: 'd7', inhalt: 'Telefonnummer austauschen', bemerkungTemplate: 'Qual è il tuo numero di telefono? Individuelle Antwort und Gegenfrage', maxPunkte: 2 },
      { id: 'd8', inhalt: 'passende Verabschiedung', bemerkungTemplate: 'Ciao, ci vediamo/alla prossima/a domani...', maxPunkte: 1 },
      { id: 'd9', inhalt: 'Flüssig vorgetragen', bemerkungTemplate: 'Abzug bei Stocken', maxPunkte: 2 },
      { id: 'd10', inhalt: 'Korrekte Aussprache', bemerkungTemplate: 'ci/ce/ch/gi/ge', maxPunkte: 2 },
      { id: 'd11', inhalt: 'Auswendig präsentiert', bemerkungTemplate: 'kein Punkt, wenn zu viel abgelesen', maxPunkte: 2 },
      { id: 'd12', inhalt: 'Beteiligung 50:50', bemerkungTemplate: 'beide SuS sprechen ca. gleich viel', maxPunkte: 1 },
      { id: 'd13', inhalt: 'Originalität', bemerkungTemplate: 'für Ausführlichkeit, gute Darbietung (Zusatzpunkt/e)', maxPunkte: 2 },
    ]
  }
];

export default function App() {
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const [studentName, setStudentName] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [additionalNote, setAdditionalNote] = useState('');

  const totalPossible = useMemo(() => {
    return selectedTemplate?.criteria.reduce((acc, c) => acc + c.maxPunkte, 0) || 0;
  }, [selectedTemplate]);

  const currentTotal = useMemo(() => {
    return Object.values(scores).reduce((acc: number, s: number) => acc + s, 0);
  }, [scores]);

  const currentVoto = useMemo(() => {
    if (totalPossible === 0) return 1;
    const val = (currentTotal / totalPossible) * 5 + 1;
    return Math.round(val * 100) / 100; // Round to 2 decimal places
  }, [currentTotal, totalPossible]);

  const handleScoreChange = (id: string, value: string) => {
    const num = parseFloat(value) || 0;
    setScores(prev => ({ ...prev, [id]: num }));
  };

  const handleCommentChange = (id: string, value: string) => {
    setComments(prev => ({ ...prev, [id]: value }));
  };

  const downloadPDF = () => {
    if (!selectedTemplate) return;

    const doc = new jsPDF();

    // Header
    doc.setDrawColor(67, 56, 202); // indigo-700
    doc.setLineWidth(1);
    doc.line(14, 25, 196, 25);
    
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(49, 46, 129); // indigo-900
    doc.text(selectedTemplate.title.toUpperCase(), 14, 20);
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139); // slate-500
    doc.text(selectedTemplate.subtitle, 14, 32);

    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59); // slate-800
    doc.setFont('helvetica', 'bold');
    doc.text('DETTAGLI SESSIONE', 14, 45);
    doc.setFont('helvetica', 'normal');
    doc.text(`Alunno/a: ${studentName}`, 14, 52);
    const formattedDate = date.split('-').reverse().join('/');
    doc.text(`Data: ${formattedDate}`, 196, 52, { align: 'right' });

    // Table
    const tableData = selectedTemplate.criteria.map(c => [
      c.inhalt,
      comments[c.id] || '',
      scores[c.id] || 0
    ]);

    autoTable(doc, {
      startY: 60,
      head: [['INHALT', 'BEMERKUNG', 'PUNKTE']],
      body: tableData,
      theme: 'grid',
      styles: { 
        fontSize: 9,
        cellPadding: 3,
        overflow: 'linebreak'
      },
      headStyles: { 
        fillColor: [79, 70, 229], // indigo-600
        textColor: [255, 255, 255], 
        fontStyle: 'bold',
        halign: 'center'
      },
      columnStyles: {
        0: { cellWidth: 75 },
        1: { cellWidth: 87 },
        2: { cellWidth: 20, halign: 'center' }
      }
    });

    const finalY = ((doc as any).lastAutoTable?.finalY || 150) + 15;
    
    // Summary Box
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.setFillColor(67, 56, 202); // indigo-700
    doc.rect(14, finalY, 182, 30, 'F');
    
    doc.setTextColor(255);
    doc.setFontSize(10);
    doc.text('RISULTATO FINALE', 20, finalY + 10);
    
    doc.setFontSize(24);
    doc.text(`${currentTotal} / ${totalPossible}`, 20, finalY + 22);
    
    doc.setFontSize(10);
    doc.text('VOTO (Formula: P/M*5+1)', 100, finalY + 10);
    doc.setFontSize(24);
    doc.text(currentVoto.toString(), 100, finalY + 22);

    let nextY = finalY + 42;

    if (additionalNote) {
      doc.setTextColor(100, 116, 139);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'italic');
      doc.text(`Note: ${additionalNote}`, 14, nextY);
      nextY += 15;
    }

    // Signature field
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('Eltern Unterschrift: __________________________', 14, nextY);

    doc.save(`Valutazione_${studentName.replace(/\s+/g, '_') || 'Dialogo'}.pdf`);
  };

  const reset = () => {
    setSelectedTemplate(null);
    setStudentName('');
    setScores({});
    setComments({});
    setAdditionalNote('');
  };

  return (
    <div className="min-h-screen bg-indigo-50/30 text-slate-900 font-sans p-4 md:p-8 flex flex-col">
      <div className="max-w-[1280px] mx-auto w-full flex-grow">
        <header className="flex justify-between items-center border-b-2 border-indigo-600 pb-6 mb-8 group">
          <div>
            <h1 className="text-3xl font-black uppercase tracking-tighter text-indigo-950 flex items-center gap-3">
              ValutaDialogo v2.0
            </h1>
            <p className="text-indigo-500 font-bold tracking-tight text-sm">Generatore Scheda di Valutazione Interazione</p>
          </div>
          <div className="flex gap-4">
            {selectedTemplate && (
              <button 
                onClick={reset}
                className="px-6 py-2 border-2 border-indigo-600 text-indigo-700 font-bold hover:bg-indigo-600 hover:text-white transition-all uppercase text-xs tracking-widest hidden sm:block"
              >
                Reset
              </button>
            )}
            <button 
              onClick={downloadPDF}
              disabled={!selectedTemplate}
              className={`px-6 py-2 bg-indigo-600 text-white font-bold flex items-center gap-2 uppercase text-xs tracking-widest transition-all ${!selectedTemplate ? 'opacity-20 cursor-not-allowed' : 'hover:bg-indigo-700 shadow-lg shadow-indigo-100'}`}
            >
              <Download size={16} />
              Scarica PDF
            </button>
          </div>
        </header>

        <AnimatePresence mode="wait">
          {!selectedTemplate ? (
            <motion.div 
              key="selection"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
            >
              {TEMPLATES.map(template => (
                <div 
                  key={template.id}
                  onClick={() => setSelectedTemplate(template)}
                  className="bg-white border border-indigo-100 p-8 shadow-sm hover:shadow-xl hover:border-indigo-300 hover:-translate-y-1 transition-all cursor-pointer group"
                >
                  <div className="flex justify-between items-start mb-6">
                    <span className="text-[10px] font-black bg-indigo-600 text-white px-2 py-0.5 tracking-tighter uppercase">{template.id}</span>
                    <Layout size={20} className="text-indigo-100 group-hover:text-indigo-600 transition-colors" />
                  </div>
                  <h3 className="text-xl font-bold mb-1 uppercase tracking-tight leading-none text-indigo-950">{template.title}</h3>
                  <p className="text-indigo-400 font-bold text-[10px] uppercase tracking-widest mb-4">{template.subtitle}</p>
                  <p className="text-slate-600 text-sm italic font-medium leading-relaxed">{template.description}</p>
                  
                  <div className="mt-8 pt-6 border-t border-indigo-50 flex items-center justify-between">
                    <span className="text-[10px] font-bold text-indigo-300 uppercase tracking-widest">{template.criteria.length} Parametri</span>
                    <ChevronRight size={16} className="text-indigo-600 opacity-0 group-hover:opacity-100 transition-all translate-x-4 group-hover:translate-x-0" />
                  </div>
                </div>
              ))}
            </motion.div>
          ) : (
            <motion.div 
              key="editor"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 30 }}
              className="grid grid-cols-12 gap-8"
            >
              {/* Sidebar: Metadata */}
              <aside className="col-span-12 lg:col-span-4 space-y-8">
                <div className="bg-white border border-indigo-100 p-8 shadow-sm">
                  <h2 className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-6">Dettagli Sessione</h2>
                  <div className="space-y-6">
                    <div className="flex flex-col group">
                      <label className="text-[10px] font-bold text-indigo-600 mb-1 tracking-widest uppercase">Partecipante</label>
                      <input 
                        type="text"
                        placeholder="Nome Alunno/a"
                        value={studentName}
                        onChange={(e) => setStudentName(e.target.value)}
                        className="border-b-2 border-indigo-100 py-2 focus:border-indigo-600 outline-none text-indigo-950 font-bold text-lg transition-all"
                      />
                    </div>
                    <div className="flex flex-col group">
                      <label className="text-[10px] font-bold text-indigo-600 mb-1 tracking-widest uppercase">Data Prova</label>
                      <input 
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="border-b-2 border-indigo-100 py-2 focus:border-indigo-600 outline-none text-indigo-950 font-bold transition-all"
                      />
                    </div>
                    <div className="flex flex-col group pt-4">
                      <label className="text-[10px] font-bold text-indigo-600 mb-1 tracking-widest uppercase">Note e Commenti Finali</label>
                      <textarea 
                        value={additionalNote}
                        onChange={(e) => setAdditionalNote(e.target.value)}
                        placeholder="Giudizio sintetico..."
                        rows={4}
                        className="border-2 border-indigo-50 bg-indigo-50/30 p-4 focus:border-indigo-600 outline-none text-indigo-900 font-medium text-sm transition-all italic leading-relaxed"
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-indigo-700 text-white p-8 shadow-2xl relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-8 opacity-10">
                    <FileText size={120} />
                  </div>
                  <h2 className="text-[10px] font-bold text-indigo-300 uppercase tracking-widest mb-6 relative z-10">Sommario Valutazione</h2>
                  
                  <div className="space-y-8 relative z-10">
                    <div className="flex justify-between items-end">
                      <div>
                        <span className="text-5xl font-light italic tracking-tighter leading-none">{currentTotal}</span>
                        <span className="text-indigo-300 font-bold ml-2">/ {totalPossible}</span>
                      </div>
                      <span className="text-[10px] font-bold opacity-60 pb-1 uppercase tracking-widest">Punteggio</span>
                    </div>

                    <div className="flex justify-between items-end border-t border-indigo-500 pt-6">
                      <span className="text-5xl font-black tracking-tighter leading-none text-cyan-300">{currentVoto}</span>
                      <div className="text-right">
                        <span className="block text-[10px] font-bold text-indigo-200 uppercase tracking-widest leading-none mb-1">Voto Finale</span>
                        <span className="text-[8px] font-mono text-indigo-400">Formula: P/M * 5 + 1</span>
                      </div>
                    </div>

                    <div className="mt-4 h-2 bg-indigo-900/50">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${(currentTotal / (totalPossible || 1)) * 100}%` }}
                        className="h-full bg-cyan-400 shadow-[0_0_15px_rgba(103,232,249,0.3)]"
                      />
                    </div>
                  </div>
                </div>
              </aside>

              {/* Main Content: Evaluation Form */}
              <section className="col-span-12 lg:col-span-8 bg-white border border-indigo-100 p-4 sm:p-10 shadow-sm flex flex-col">
                <div className="flex justify-between items-center mb-10 pb-6 border-b border-indigo-50">
                  <h2 className="text-2xl font-black text-indigo-950 uppercase tracking-tighter">Parametri di Valutazione</h2>
                  <span className="text-[10px] bg-indigo-50 px-3 py-1 text-indigo-600 font-black uppercase tracking-widest italic">{selectedTemplate.id}</span>
                </div>

                <div className="space-y-12">
                  {selectedTemplate.criteria.map((item, idx) => (
                    <div key={item.id} className="group">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
                        <h3 className="font-bold text-indigo-950 flex items-center gap-4 group-hover:translate-x-2 transition-transform">
                          <span className="w-8 h-8 flex-shrink-0 flex items-center justify-center bg-indigo-600 text-white text-[10px] font-black">
                            {(idx + 1).toString().padStart(2, '0')}
                          </span>
                          <span className="uppercase tracking-tight text-sm font-bold">{item.inhalt}</span>
                        </h3>
                        <div className="flex items-center gap-4 w-full sm:w-auto bg-indigo-50/30 p-2 sm:p-0 sm:bg-transparent">
                          <div className="flex-grow sm:flex-grow-0 flex items-center gap-2">
                             <input 
                              type="number"
                              min="0"
                              max={item.maxPunkte}
                              step="0.5"
                              value={scores[item.id] || 0}
                              onChange={(e) => handleScoreChange(item.id, e.target.value)}
                              className="w-16 h-10 border-2 border-indigo-100 focus:border-indigo-600 text-center font-bold outline-none transition-colors text-indigo-900"
                            />
                            <span className="text-[10px] font-black text-indigo-300">/ {item.maxPunkte}</span>
                          </div>
                        </div>
                      </div>

                      <div className="relative">
                        <textarea 
                          placeholder={item.bemerkungTemplate || "Osservazioni..."}
                          value={comments[item.id] || ''}
                          onChange={(e) => handleCommentChange(item.id, e.target.value)}
                          rows={1}
                          className="w-full bg-indigo-50/20 border-l-4 border-indigo-200 focus:border-indigo-600 p-3 text-sm text-slate-700 outline-none transition-all placeholder:italic min-h-[44px]"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Final Button for Mobile */}
                <div className="mt-16 pt-10 border-t border-indigo-600 lg:hidden">
                  <button 
                    onClick={downloadPDF}
                    className="w-full bg-indigo-600 text-white py-6 font-black uppercase tracking-[0.2em] text-sm flex items-center justify-center gap-4 shadow-xl active:scale-[0.98] transition-all"
                  >
                    <Download size={24} />
                    Finalizza PDF
                  </button>
                </div>
              </section>
            </motion.div>
          )}
        </AnimatePresence>

        <footer className="mt-16 pt-8 border-t border-indigo-100 flex flex-col md:flex-row justify-between items-center gap-6 text-[10px] text-indigo-300 font-bold uppercase tracking-[0.2em]">
          <div className="flex flex-wrap justify-center gap-6">
            <span>VERSION: 2.1.0</span>
            <span>COLOR: INDIGO_CYAN</span>
            <span>ENGINE: GEOMETRIC</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
