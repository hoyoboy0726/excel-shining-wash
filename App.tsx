
import React, { useState, useCallback, useRef } from 'react';
import { 
  FileSpreadsheet, 
  Trash2, 
  Eraser, 
  Calendar, 
  Download, 
  RotateCcw, 
  Upload, 
  Table as TableIcon,
  X,
  CheckCircle2,
  AlertCircle,
  Info,
  Beaker
} from 'lucide-react';
import { 
  parseExcelFile, 
  exportToExcel, 
  removeDuplicates, 
  removeEmptyRows, 
  trimWhitespace, 
  standardizeDates,
  generateSampleData
} from './utils/excelUtils';
import { DataRow, DataState, Notification } from './types';

const App: React.FC = () => {
  const [data, setData] = useState<DataState | null>(null);
  const [loading, setLoading] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addNotification = useCallback((message: string, type: Notification['type'] = 'info') => {
    const id = Math.random().toString(36).substring(2, 9);
    setNotifications(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 4000);
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    try {
      const parsedData = await parseExcelFile(file);
      setData(parsedData);
      addNotification(`成功載入 ${parsedData.rows.length} 筆資料。`, 'success');
    } catch (error) {
      addNotification('解析 Excel 檔案出錯。請確保檔案格式正確 (.xlsx 或 .xls)。', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateTest = () => {
    setLoading(true);
    setTimeout(() => {
      const sample = generateSampleData();
      setData(sample);
      addNotification('已生成測試資料！請嘗試使用上方的清洗工具。', 'success');
      setLoading(false);
    }, 600);
  };

  const handleCleaningAction = (action: string) => {
    if (!data) return;

    let result: { cleaned: DataRow[], count: number };
    let message = '';

    switch (action) {
      case 'duplicates':
        result = removeDuplicates(data.rows);
        message = `已刪除 ${result.count} 筆重複資料。`;
        break;
      case 'empty':
        result = removeEmptyRows(data.rows);
        message = `已刪除 ${result.count} 筆空白列。`;
        break;
      case 'trim':
        result = trimWhitespace(data.rows);
        message = `已修剪 ${result.count} 個儲存格的空白。`;
        break;
      case 'dates':
        result = standardizeDates(data.rows);
        message = `已標準化 ${result.count} 個日期欄位。`;
        break;
      default:
        return;
    }

    setData(prev => prev ? { ...prev, rows: result.cleaned } : null);
    addNotification(message, result.count > 0 ? 'success' : 'info');
  };

  const handleReset = () => {
    if (!data) return;
    setData(prev => prev ? { ...prev, rows: [...prev.originalRows] } : null);
    addNotification('資料已還原至原始上傳狀態。', 'info');
  };

  const filteredRows = data?.rows.filter(row => 
    Object.values(row).some(val => 
      String(val).toLowerCase().includes(searchTerm.toLowerCase())
    )
  ) || [];

  return (
    <div className="min-h-screen flex flex-col">
      {/* 標頭 */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2">
          <div className="bg-emerald-100 p-2 rounded-lg">
            <FileSpreadsheet className="text-emerald-600 w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-800 tracking-tight">Excel 閃亮清洗</h1>
        </div>

        {data && (
          <div className="flex items-center gap-3">
             <div className="relative">
              <input
                type="text"
                placeholder="搜尋資料列..."
                className="pl-9 pr-4 py-2 bg-slate-100 border-none rounded-full text-sm focus:ring-2 focus:ring-emerald-500 w-64 transition-all"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <TableIcon className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            </div>
            <button 
              onClick={() => exportToExcel(data.rows)}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-full text-sm font-medium transition-colors shadow-sm"
            >
              <Download className="w-4 h-4" />
              下載 Excel
            </button>
            <button 
              onClick={() => {
                setData(null);
                setSearchTerm('');
              }}
              className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
              title="關閉檔案"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}
      </header>

      {/* 主要內容 */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        {!data ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6">
            <div 
              className="max-w-2xl w-full border-2 border-dashed border-slate-300 rounded-3xl p-12 text-center bg-white hover:border-emerald-400 hover:bg-emerald-50/30 transition-all cursor-pointer group"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); }}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files[0];
                if (file && (file.name.endsWith('.xlsx') || file.name.endsWith('.xls'))) {
                  const event = { target: { files: e.dataTransfer.files } } as any;
                  handleFileUpload(event);
                } else {
                  addNotification('目前僅支援 Excel 檔案 (.xlsx, .xls)。', 'error');
                }
              }}
            >
              <div className="bg-slate-100 w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 group-hover:bg-emerald-100 transition-all">
                <Upload className="w-10 h-10 text-slate-400 group-hover:text-emerald-600" />
              </div>
              <h2 className="text-2xl font-semibold text-slate-800 mb-2">上傳您的 Excel 檔案</h2>
              <p className="text-slate-500 mb-8 max-w-sm mx-auto">
                將試算表拖放至此處，或點擊瀏覽檔案。支援 .xlsx 和 .xls 格式。
              </p>
              
              <div className="flex items-center justify-center gap-4">
                <button className="bg-slate-800 text-white px-8 py-3 rounded-xl font-medium hover:bg-slate-900 transition-colors">
                  選擇檔案
                </button>
                <div className="text-slate-300 font-bold px-2 italic">或</div>
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    handleGenerateTest();
                  }}
                  className="bg-white text-slate-700 border border-slate-200 px-6 py-3 rounded-xl font-medium hover:bg-slate-50 transition-colors flex items-center gap-2"
                >
                  <Beaker className="w-4 h-4 text-purple-500" />
                  生成測試資料
                </button>
              </div>
              
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept=".xlsx, .xls"
                onChange={handleFileUpload}
              />
            </div>
            
            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl">
              <div className="p-6 bg-white rounded-2xl shadow-sm border border-slate-100">
                <div className="bg-blue-100 p-2 w-fit rounded-lg mb-4">
                  <CheckCircle2 className="w-5 h-5 text-blue-600" />
                </div>
                <h3 className="font-semibold text-slate-800 mb-1">在地化處理</h3>
                <p className="text-xs text-slate-500">您的資料不會離開瀏覽器，確保隱私與安全。</p>
              </div>
              <div className="p-6 bg-white rounded-2xl shadow-sm border border-slate-100">
                <div className="bg-purple-100 p-2 w-fit rounded-lg mb-4">
                  <Eraser className="w-5 h-5 text-purple-600" />
                </div>
                <h3 className="font-semibold text-slate-800 mb-1">智慧清理</h3>
                <p className="text-xs text-slate-500">使用智慧演算法快速偵測重複項與雜亂格式。</p>
              </div>
              <div className="p-6 bg-white rounded-2xl shadow-sm border border-slate-100">
                <div className="bg-orange-100 p-2 w-fit rounded-lg mb-4">
                  <RotateCcw className="w-5 h-5 text-orange-600" />
                </div>
                <h3 className="font-semibold text-slate-800 mb-1">輕鬆還原</h3>
                <p className="text-xs text-slate-500">大膽嘗試！您可以隨時還原至原始資料狀態。</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* 工具列 */}
            <div className="bg-white border-b border-slate-200 px-6 py-3 flex flex-wrap items-center gap-2 shadow-sm z-20">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-2">資料清洗工具</span>
              <button 
                onClick={() => handleCleaningAction('duplicates')}
                className="flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-slate-100 text-slate-700 text-sm font-medium border border-slate-200 transition-colors"
              >
                <Trash2 className="w-4 h-4 text-red-500" />
                刪除重複資料
              </button>
              <button 
                onClick={() => handleCleaningAction('empty')}
                className="flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-slate-100 text-slate-700 text-sm font-medium border border-slate-200 transition-colors"
              >
                <Eraser className="w-4 h-4 text-orange-500" />
                移除空白列
              </button>
              <button 
                onClick={() => handleCleaningAction('trim')}
                className="flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-slate-100 text-slate-700 text-sm font-medium border border-slate-200 transition-colors"
              >
                <CheckCircle2 className="w-4 h-4 text-blue-500" />
                修剪空白
              </button>
              <button 
                onClick={() => handleCleaningAction('dates')}
                className="flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-slate-100 text-slate-700 text-sm font-medium border border-slate-200 transition-colors"
              >
                <Calendar className="w-4 h-4 text-emerald-500" />
                修正日期格式
              </button>
              
              <div className="h-8 w-px bg-slate-200 mx-2" />
              
              <button 
                onClick={handleReset}
                className="flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-slate-100 text-slate-600 text-sm font-medium border border-slate-200 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                重設資料
              </button>

              <div className="ml-auto flex items-center gap-4">
                <div className="text-xs text-slate-500">
                  顯示第 <span className="font-bold text-slate-800">{filteredRows.length}</span> 筆（共 {data.rows.length} 筆）
                </div>
              </div>
            </div>

            {/* 表格區域 */}
            <div className="flex-1 overflow-auto bg-slate-50">
              {filteredRows.length > 0 ? (
                <table className="min-w-full border-collapse bg-white">
                  <thead className="sticky top-0 z-10">
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider w-12 border-r border-slate-200">#</th>
                      {data.headers.map((header, idx) => (
                        <th key={idx} className="px-4 py-3 text-left text-xs font-bold text-slate-600 uppercase tracking-wider border-r border-slate-200 last:border-r-0">
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRows.slice(0, 1000).map((row, rowIdx) => (
                      <tr key={rowIdx} className="hover:bg-slate-50 transition-colors group">
                        <td className="px-4 py-2.5 text-xs text-slate-400 font-mono border-r border-slate-100 bg-slate-50/50">{rowIdx + 1}</td>
                        {data.headers.map((header, colIdx) => (
                          <td key={colIdx} className="px-4 py-2.5 text-sm text-slate-700 border-r border-slate-100 last:border-r-0 whitespace-nowrap overflow-hidden text-ellipsis max-w-[200px]">
                            {String(row[header] ?? '')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-400">
                   <div className="bg-slate-100 p-4 rounded-full mb-4">
                     <AlertCircle className="w-8 h-8" />
                   </div>
                   <p className="text-lg font-medium">找不到符合的結果</p>
                   <p className="text-sm">請嘗試調整搜尋關鍵字</p>
                </div>
              )}
              {filteredRows.length > 1000 && (
                <div className="p-4 text-center bg-slate-100 text-slate-500 text-sm">
                  目前僅顯示前 1,000 筆資料。清洗動作將套用至全部 {data.rows.length} 筆資料。
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* 頁尾 / 狀態列 */}
      {data && (
        <footer className="bg-white border-t border-slate-200 px-6 py-2 flex items-center justify-between text-xs text-slate-400">
          <div className="flex gap-4">
            <span className="flex items-center gap-1"><TableIcon className="w-3 h-3" /> {data.headers.length} 欄位</span>
            <span className="flex items-center gap-1"><FileSpreadsheet className="w-3 h-3" /> {data.rows.length} 資料列</span>
          </div>
          <div>
            Excel 閃亮清洗 v1.0 • 在地化處理已啟動
          </div>
        </footer>
      )}

      {/* 通知圖層 */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 pointer-events-none">
        {notifications.map((n) => (
          <div 
            key={n.id} 
            className={`
              pointer-events-auto flex items-center gap-3 px-5 py-4 rounded-2xl shadow-xl min-w-[300px] border transform transition-all duration-300 animate-in slide-in-from-right-10
              ${n.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-800' : 
                n.type === 'error' ? 'bg-red-50 border-red-100 text-red-800' : 
                n.type === 'warning' ? 'bg-orange-50 border-orange-100 text-orange-800' : 
                'bg-slate-800 border-slate-700 text-white'}
            `}
          >
            {n.type === 'success' && <CheckCircle2 className="w-5 h-5" />}
            {n.type === 'error' && <AlertCircle className="w-5 h-5" />}
            {n.type === 'info' && <Info className="w-5 h-5" />}
            <p className="text-sm font-medium flex-1">{n.message}</p>
          </div>
        ))}
      </div>

      {loading && (
        <div className="fixed inset-0 bg-slate-900/10 backdrop-blur-[2px] z-[100] flex items-center justify-center">
          <div className="bg-white p-6 rounded-3xl shadow-2xl flex flex-col items-center">
            <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="text-sm font-semibold text-slate-800">資料處理中...</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
