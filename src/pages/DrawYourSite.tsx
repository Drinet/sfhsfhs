import { useRef, useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Trash2, Pencil, Eraser, Square, Circle, Minus, Plus, ChevronLeft, ChevronRight, X, Undo, ChevronDown, Check, Paintbrush, Upload, Move } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface CanvasPage {
  pageNumber: number;
  imageData: string;
  pageName: string;
}

interface CanvasImage {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  src: string;
}

export function DrawYourSite() {
  const navigate = useNavigate();
  const location = useLocation();
  const initialPages = location.state?.canvasPages;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [context, setContext] = useState<CanvasRenderingContext2D | null>(null);
  const [tool, setTool] = useState<'pen' | 'eraser' | 'rectangle' | 'circle' | 'line' | 'fill' | 'move'>('pen');
  const [images, setImages] = useState<CanvasImage[]>([]);
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [resizing, setResizing] = useState(false);
  const resizeCornerRef = useRef<string | null>(null);
  const [color, setColor] = useState('#1e3a5f');
  const [customColor, setCustomColor] = useState('#1e3a5f');
  const [lineWidth, setLineWidth] = useState(3);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [startPos, setStartPos] = useState<{ x: number; y: number } | null>(null);
  const [canvasHeight, setCanvasHeight] = useState(800);
  const [history, setHistory] = useState<string[]>([]);
  const [historyStep, setHistoryStep] = useState(-1);
  const [showShapesDropdown, setShowShapesDropdown] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const [pages, setPages] = useState<CanvasPage[]>(initialPages && initialPages.length > 0 ? initialPages : [{ pageNumber: 1, imageData: '', pageName: 'Front Page' }]);
  const [currentPageIndex, setCurrentPageIndex] = useState(0);

  const MAX_PAGES = 7;

  const colors = [
    { name: 'Navy', value: '#1e3a5f' },
    { name: 'Teal', value: '#14b8a6' },
    { name: 'Orange', value: '#fb923c' },
    { name: 'Black', value: '#000000' },
    { name: 'Gray', value: '#6b7280' },
    { name: 'Red', value: '#ef4444' },
    { name: 'Blue', value: '#3b82f6' },
    { name: 'Green', value: '#10b981' },
    { name: 'Yellow', value: '#fbbf24' },
    { name: 'Pink', value: '#ec4899' },
    { name: 'Purple', value: '#a855f7' },
    { name: 'White', value: '#ffffff' },
  ];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = canvasHeight;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    setContext(ctx);

    const currentPageData = pages[currentPageIndex]?.imageData;
    if (currentPageData) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0);
        const imageData = canvas.toDataURL('image/png');
        setHistory([imageData]);
        setHistoryStep(0);
      };
      img.src = currentPageData;
    } else {
      const imageData = canvas.toDataURL('image/png');
      setHistory([imageData]);
      setHistoryStep(0);
    }
  }, [canvasHeight, currentPageIndex]);

  const saveToHistory = () => {
    const canvas = canvasRef.current;
    if (!canvas || !context) return;

    const imageData = canvas.toDataURL('image/png');
    const newHistory = history.slice(0, historyStep + 1);
    newHistory.push(imageData);

    if (newHistory.length > 50) {
      newHistory.shift();
    } else {
      setHistoryStep(prev => prev + 1);
    }

    setHistory(newHistory);
  };

  const undo = () => {
    if (historyStep <= 0 || !context || !canvasRef.current) return;

    const newStep = historyStep - 1;
    setHistoryStep(newStep);

    const canvas = canvasRef.current;
    const img = new Image();
    img.onload = () => {
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(img, 0, 0);
      saveCurrentPage();
    };
    img.src = history[newStep];
  };

  const saveCurrentPage = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const imageData = canvas.toDataURL('image/png');

    const updatedPages = [...pages];
    updatedPages[currentPageIndex] = {
      ...updatedPages[currentPageIndex],
      imageData,
    };
    setPages(updatedPages);
  };

  const addPage = () => {
    if (pages.length >= MAX_PAGES) return;

    saveCurrentPage();

    const newPage: CanvasPage = {
      pageNumber: pages.length + 1,
      imageData: '',
      pageName: `Page ${pages.length + 1}`,
    };

    setPages([...pages, newPage]);
    setCurrentPageIndex(pages.length);
    setHasDrawn(false);
  };

  const removePage = (index: number) => {
    if (pages.length === 1) return;

    const updatedPages = pages.filter((_, i) => i !== index).map((page, i) => ({
      ...page,
      pageNumber: i + 1,
    }));

    setPages(updatedPages);
    setCurrentPageIndex(Math.max(0, index - 1));
  };

  const goToPage = (index: number) => {
    saveCurrentPage();
    setCurrentPageIndex(index);
    setHasDrawn(pages[index]?.imageData ? true : false);
  };

  const getCoordinates = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    return { x, y };
  };

  const floodFill = (x: number, y: number, fillColor: string) => {
    const canvas = canvasRef.current;
    if (!canvas || !context) return;

    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = imageData.data;
    const startPos = (Math.floor(y) * canvas.width + Math.floor(x)) * 4;

    const startR = pixels[startPos];
    const startG = pixels[startPos + 1];
    const startB = pixels[startPos + 2];
    const startA = pixels[startPos + 3];

    const fillR = parseInt(fillColor.slice(1, 3), 16);
    const fillG = parseInt(fillColor.slice(3, 5), 16);
    const fillB = parseInt(fillColor.slice(5, 7), 16);

    if (startR === fillR && startG === fillG && startB === fillB) return;

    const stack: [number, number][] = [[Math.floor(x), Math.floor(y)]];
    const visited = new Set<string>();

    while (stack.length > 0) {
      const [currentX, currentY] = stack.pop()!;
      const key = `${currentX},${currentY}`;

      if (visited.has(key)) continue;
      if (currentX < 0 || currentX >= canvas.width || currentY < 0 || currentY >= canvas.height) continue;

      const pos = (currentY * canvas.width + currentX) * 4;
      const r = pixels[pos];
      const g = pixels[pos + 1];
      const b = pixels[pos + 2];
      const a = pixels[pos + 3];

      if (r !== startR || g !== startG || b !== startB || a !== startA) continue;

      visited.add(key);
      pixels[pos] = fillR;
      pixels[pos + 1] = fillG;
      pixels[pos + 2] = fillB;
      pixels[pos + 3] = 255;

      stack.push([currentX + 1, currentY]);
      stack.push([currentX - 1, currentY]);
      stack.push([currentX, currentY + 1]);
      stack.push([currentX, currentY - 1]);
    }

    context.putImageData(imageData, 0, 0);
  };

  const getResizeCorner = (x: number, y: number, img: CanvasImage): string | null => {
    const cornerSize = 20;
    if (x >= img.x + img.width - cornerSize && x <= img.x + img.width &&
        y >= img.y + img.height - cornerSize && y <= img.y + img.height) {
      return 'br';
    }
    if (x >= img.x && x <= img.x + cornerSize &&
        y >= img.y && y <= img.y + cornerSize) {
      return 'tl';
    }
    if (x >= img.x + img.width - cornerSize && x <= img.x + img.width &&
        y >= img.y && y <= img.y + cornerSize) {
      return 'tr';
    }
    if (x >= img.x && x <= img.x + cornerSize &&
        y >= img.y + img.height - cornerSize && y <= img.y + img.height) {
      return 'bl';
    }
    return null;
  };

  const handleImageClick = (x: number, y: number) => {
    for (let i = images.length - 1; i >= 0; i--) {
      const img = images[i];
      if (x >= img.x && x <= img.x + img.width && y >= img.y && y <= img.y + img.height) {
        setSelectedImageId(img.id);
        const corner = getResizeCorner(x, y, img);
        if (corner) {
          setResizing(true);
          resizeCornerRef.current = corner;
        } else {
          setDragOffset({ x: x - img.x, y: y - img.y });
        }
        return true;
      }
    }
    return false;
  };

  const redrawCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas || !context) return;

    if (pages[currentPageIndex]?.imageData) {
      const img = new Image();
      img.onload = () => {
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(img, 0, 0);

        images.forEach(imgData => {
          const image = new Image();
          image.onload = () => {
            context.drawImage(image, imgData.x, imgData.y, imgData.width, imgData.height);
            if (imgData.id === selectedImageId) {
              context.strokeStyle = '#0ea5e9';
              context.lineWidth = 3;
              context.strokeRect(imgData.x, imgData.y, imgData.width, imgData.height);

              const cornerSize = 15;
              context.fillStyle = '#0ea5e9';
              context.fillRect(imgData.x + imgData.width - cornerSize, imgData.y + imgData.height - cornerSize, cornerSize, cornerSize);
              context.fillRect(imgData.x, imgData.y, cornerSize, cornerSize);
              context.fillRect(imgData.x + imgData.width - cornerSize, imgData.y, cornerSize, cornerSize);
              context.fillRect(imgData.x, imgData.y + imgData.height - cornerSize, cornerSize, cornerSize);
            }
          };
          image.src = imgData.src;
        });
      };
      img.src = pages[currentPageIndex].imageData;
    }
  };

  useEffect(() => {
    redrawCanvas();
  }, [images, selectedImageId]);

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!context) return;

    e.preventDefault();
    const { x, y } = getCoordinates(e);

    if (tool === 'fill') {
      floodFill(x, y, color);
      saveToHistory();
      saveCurrentPage();
      return;
    }

    if (tool === 'move') {
      if (handleImageClick(x, y)) {
        setIsDrawing(true);
        return;
      }
      setSelectedImageId(null);
      return;
    }

    setIsDrawing(true);
    setHasDrawn(true);

    if (tool === 'pen' || tool === 'eraser') {
      context.beginPath();
      context.moveTo(x, y);
    } else {
      setStartPos({ x, y });
    }
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !context || !canvasRef.current) return;

    e.preventDefault();

    const { x, y } = getCoordinates(e);

    if (tool === 'move' && selectedImageId) {
      if (resizing && resizeCornerRef.current) {
        const updatedImages = images.map(img => {
          if (img.id === selectedImageId) {
            const corner = resizeCornerRef.current;
            let newWidth = img.width;
            let newHeight = img.height;
            let newX = img.x;
            let newY = img.y;

            if (corner === 'br') {
              newWidth = Math.max(50, x - img.x);
              newHeight = Math.max(50, y - img.y);
            } else if (corner === 'tl') {
              newWidth = Math.max(50, img.width + (img.x - x));
              newHeight = Math.max(50, img.height + (img.y - y));
              newX = x;
              newY = y;
            } else if (corner === 'tr') {
              newWidth = Math.max(50, x - img.x);
              newHeight = Math.max(50, img.height + (img.y - y));
              newY = y;
            } else if (corner === 'bl') {
              newWidth = Math.max(50, img.width + (img.x - x));
              newHeight = Math.max(50, y - img.y);
              newX = x;
            }

            return { ...img, x: newX, y: newY, width: newWidth, height: newHeight };
          }
          return img;
        });
        setImages(updatedImages);
        requestAnimationFrame(redrawCanvas);
        return;
      } else if (dragOffset) {
        const updatedImages = images.map(img =>
          img.id === selectedImageId
            ? { ...img, x: x - dragOffset.x, y: y - dragOffset.y }
            : img
        );
        setImages(updatedImages);
        requestAnimationFrame(redrawCanvas);
        return;
      }
    }

    if (tool === 'pen') {
      context.globalCompositeOperation = 'source-over';
      context.strokeStyle = color;
      context.lineWidth = lineWidth;
      context.lineTo(x, y);
      context.stroke();
    } else if (tool === 'eraser') {
      context.globalCompositeOperation = 'destination-out';
      context.lineWidth = lineWidth * 3;
      context.lineTo(x, y);
      context.stroke();
    } else if (startPos && historyStep >= 0) {
      const canvas = canvasRef.current;
      const img = new Image();
      img.onload = () => {
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(img, 0, 0);

        context.globalCompositeOperation = 'source-over';
        context.strokeStyle = color;
        context.lineWidth = lineWidth;

        if (tool === 'rectangle') {
          const width = x - startPos.x;
          const height = y - startPos.y;
          context.strokeRect(startPos.x, startPos.y, width, height);
        } else if (tool === 'circle') {
          const radius = Math.sqrt(Math.pow(x - startPos.x, 2) + Math.pow(y - startPos.y, 2));
          context.beginPath();
          context.arc(startPos.x, startPos.y, radius, 0, 2 * Math.PI);
          context.stroke();
        } else if (tool === 'line') {
          context.beginPath();
          context.moveTo(startPos.x, startPos.y);
          context.lineTo(x, y);
          context.stroke();
        }
      };
      img.src = history[historyStep];
    }
  };

  const stopDrawing = () => {
    if (!context) return;
    setIsDrawing(false);
    context.closePath();
    setStartPos(null);
    setDragOffset(null);
    setResizing(false);
    resizeCornerRef.current = null;
    saveToHistory();
    saveCurrentPage();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const fileExt = file.name.split('.').pop();
        const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('canvas-images')
          .upload(fileName, file);

        if (uploadError) {
          console.error('Upload error:', uploadError);
          continue;
        }

        const { data: { publicUrl } } = supabase.storage
          .from('canvas-images')
          .getPublicUrl(fileName);

        const img = new Image();
        img.onload = () => {
          const maxWidth = 300;
          const maxHeight = 300;
          let width = img.width;
          let height = img.height;

          if (width > maxWidth || height > maxHeight) {
            const ratio = Math.min(maxWidth / width, maxHeight / height);
            width *= ratio;
            height *= ratio;
          }

          const newImage: CanvasImage = {
            id: Math.random().toString(36).substring(2),
            x: 50,
            y: 50,
            width,
            height,
            src: publicUrl,
          };

          setImages(prev => [...prev, newImage]);
          setHasDrawn(true);
        };
        img.src = publicUrl;
      }
    } catch (error) {
      console.error('Error uploading files:', error);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const clearCanvas = () => {
    if (!context || !canvasRef.current) return;

    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    setHasDrawn(false);
    saveToHistory();
    saveCurrentPage();
    setShowClearConfirm(false);
  };

  const increaseHeight = () => {
    saveCurrentPage();
    setCanvasHeight(prev => prev + 300);
  };

  const handleDone = () => {
    saveCurrentPage();

    const pagesWithContent = pages.filter(p => p.imageData);
    const selectedPackage = pagesWithContent.length > 1 ? 'standard' : 'basic';

    navigate('/order', {
      state: {
        canvasPages: pages,
        selectedPackage
      }
    });
  };

  return (
    <div className="min-h-screen bg-gray-900 font-body">
      <div className="fixed top-0 left-0 right-0 bg-gray-800/95 backdrop-blur-sm border-b border-gray-700 z-50 shadow-xl">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <h1 className="font-heading font-bold text-2xl text-white">Draw Your Site</h1>
              <div className="hidden sm:flex items-center gap-2 text-sm text-gray-300">
                <span>Page {currentPageIndex + 1} of {pages.length}</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleDone}
                className="flex items-center gap-2 bg-teal text-white px-6 py-2.5 rounded-lg font-semibold hover:bg-teal/90 transition-colors shadow-lg"
              >
                <Check className="w-5 h-5" />
                Done
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="pt-24 pb-8">
        <div className="max-w-7xl mx-auto px-4">
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-4 mb-6">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => goToPage(Math.max(0, currentPageIndex - 1))}
                  disabled={currentPageIndex === 0}
                  className="p-2 rounded-lg bg-gray-700 border border-gray-600 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-5 h-5 text-white" />
                </button>

                <input
                  type="text"
                  value={pages[currentPageIndex]?.pageName || ''}
                  onChange={(e) => {
                    const updatedPages = [...pages];
                    updatedPages[currentPageIndex].pageName = e.target.value;
                    setPages(updatedPages);
                  }}
                  className="px-4 py-2 text-sm bg-gray-700 text-white border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal"
                  placeholder="Page name"
                />

                <button
                  onClick={() => goToPage(Math.min(pages.length - 1, currentPageIndex + 1))}
                  disabled={currentPageIndex === pages.length - 1}
                  className="p-2 rounded-lg bg-gray-700 border border-gray-600 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="w-5 h-5 text-white" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={addPage}
                  disabled={pages.length >= MAX_PAGES}
                  className="flex items-center gap-1 px-4 py-2 rounded-lg text-sm font-medium bg-teal text-white hover:bg-teal/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Add Page {pages.length >= MAX_PAGES ? '(Max 7)' : ''}
                </button>

                {pages.length > 1 && (
                  <button
                    onClick={() => removePage(currentPageIndex)}
                    className="flex items-center gap-1 px-4 py-2 rounded-lg text-sm font-medium bg-red-600 text-white hover:bg-red-700 transition-colors"
                  >
                    <X className="w-4 h-4" />
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="bg-gray-800 rounded-xl border border-gray-700 p-4 mb-6">
            <div className="flex items-center gap-3 flex-wrap">
              <button
                onClick={() => setTool('pen')}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  tool === 'pen'
                    ? 'bg-teal text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                <Pencil className="w-4 h-4" />
                Pen
              </button>

              <button
                onClick={() => setTool('eraser')}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  tool === 'eraser'
                    ? 'bg-orange text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                <Eraser className="w-4 h-4" />
                Eraser
              </button>

              <button
                onClick={() => setTool('fill')}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  tool === 'fill'
                    ? 'bg-teal text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                <Paintbrush className="w-4 h-4" />
                Fill
              </button>

              <div className="relative">
                <button
                  onClick={() => setShowShapesDropdown(!showShapesDropdown)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    ['line', 'rectangle', 'circle'].includes(tool)
                      ? 'bg-teal text-white'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  {tool === 'line' && <Minus className="w-4 h-4" />}
                  {tool === 'rectangle' && <Square className="w-4 h-4" />}
                  {tool === 'circle' && <Circle className="w-4 h-4" />}
                  {!['line', 'rectangle', 'circle'].includes(tool) && <Square className="w-4 h-4" />}
                  Shapes
                  <ChevronDown className="w-4 h-4" />
                </button>

                {showShapesDropdown && (
                  <div className="absolute top-full left-0 mt-1 bg-gray-700 border border-gray-600 rounded-lg shadow-lg z-10 min-w-[140px]">
                    <button
                      onClick={() => {
                        setTool('line');
                        setShowShapesDropdown(false);
                      }}
                      className="flex items-center gap-2 px-4 py-2 w-full text-sm font-medium text-gray-300 hover:bg-teal hover:text-white transition-colors rounded-t-lg"
                    >
                      <Minus className="w-4 h-4" />
                      Line
                    </button>
                    <button
                      onClick={() => {
                        setTool('rectangle');
                        setShowShapesDropdown(false);
                      }}
                      className="flex items-center gap-2 px-4 py-2 w-full text-sm font-medium text-gray-300 hover:bg-teal hover:text-white transition-colors"
                    >
                      <Square className="w-4 h-4" />
                      Rectangle
                    </button>
                    <button
                      onClick={() => {
                        setTool('circle');
                        setShowShapesDropdown(false);
                      }}
                      className="flex items-center gap-2 px-4 py-2 w-full text-sm font-medium text-gray-300 hover:bg-teal hover:text-white transition-colors rounded-b-lg"
                    >
                      <Circle className="w-4 h-4" />
                      Circle
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-gray-300">Size:</label>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={lineWidth}
                  onChange={(e) => setLineWidth(Number(e.target.value))}
                  className="w-24"
                />
                <span className="text-sm text-gray-400 w-8">{lineWidth}px</span>
              </div>

              <button
                onClick={() => setTool('move')}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  tool === 'move'
                    ? 'bg-teal text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                <Move className="w-4 h-4" />
                Move
              </button>

              <label className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium bg-gray-700 text-gray-300 hover:bg-gray-600 transition-colors cursor-pointer">
                <Upload className="w-4 h-4" />
                {uploading ? 'Uploading...' : 'Upload'}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                  disabled={uploading}
                />
              </label>

              <button
                onClick={undo}
                disabled={historyStep <= 0}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium bg-gray-700 text-gray-300 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Undo className="w-4 h-4" />
                Undo
              </button>

              <button
                onClick={() => setShowClearConfirm(true)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium bg-red-600 text-white hover:bg-red-700 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Clear
              </button>
            </div>

            {tool !== 'eraser' && tool !== 'move' && (
              <div className="mt-4 pt-4 border-t border-gray-700">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-gray-300">Color:</span>
                  {colors.map((c) => (
                    <button
                      key={c.value}
                      onClick={() => {
                        setColor(c.value);
                        setCustomColor(c.value);
                      }}
                      className={`w-8 h-8 rounded-full border-2 transition-all ${
                        color === c.value ? 'border-teal scale-110 ring-2 ring-teal ring-offset-2 ring-offset-gray-800' : 'border-gray-600 hover:scale-105'
                      }`}
                      style={{ backgroundColor: c.value }}
                      title={c.name}
                    />
                  ))}
                  <input
                    type="color"
                    value={customColor}
                    onChange={(e) => {
                      setCustomColor(e.target.value);
                      setColor(e.target.value);
                    }}
                    className="w-10 h-8 rounded border border-gray-600 cursor-pointer"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="relative bg-white rounded-lg border-2 border-gray-700 overflow-hidden shadow-2xl">
            <canvas
              ref={canvasRef}
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
              onTouchStart={startDrawing}
              onTouchMove={draw}
              onTouchEnd={stopDrawing}
              className="w-full cursor-crosshair touch-none"
              style={{ touchAction: 'none', height: `${canvasHeight}px` }}
            />
            {!hasDrawn && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <p className="text-gray-400 text-lg">Start drawing your website design here</p>
              </div>
            )}

            {showClearConfirm && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                <div className="bg-gray-800 rounded-xl shadow-2xl p-6 max-w-sm mx-4 border border-gray-700">
                  <h3 className="font-semibold text-lg text-white mb-2">Clear Canvas?</h3>
                  <p className="text-sm text-gray-300 mb-4">This will erase all your work on this page. This action cannot be undone.</p>
                  <div className="flex gap-3">
                    <button
                      onClick={() => setShowClearConfirm(false)}
                      className="flex-1 px-4 py-2 bg-gray-700 text-gray-300 rounded-lg font-medium hover:bg-gray-600 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={clearCanvas}
                      className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={increaseHeight}
            className="w-full mt-6 flex items-center justify-center gap-2 px-4 py-3 bg-gray-800 text-gray-300 rounded-lg hover:bg-gray-700 transition-colors font-medium text-sm border border-gray-700"
          >
            <Plus className="w-4 h-4" />
            Add More Vertical Space
          </button>
        </div>
      </div>
    </div>
  );
}
