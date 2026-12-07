import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import documentService from '../../services/documentService';
import Spinner from '../../components/common/Spinner';
import toast from 'react-hot-toast';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Tabs from '../../components/common/Tabs';
import DocumentChatTab from "../../components/chat/DocumentChatTab";
import AIActions from '../../components/ai/AiActions';
import FlashcardManager from '../../components/flashcards/FlashcardManager';
import QuizManager from '../../components/quizzes/QuizManager';

const DocumentDetailPage = () => {

  const { id } = useParams();
  const [document, setDocument] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('Content');

  const [pdfUrl, setPdfUrl] = useState(null);
  const [pdfUrlLoading, setPdfUrlLoading] = useState(false);

  useEffect(() => {
    const fetchDocumentDetails = async () => {
      try {
        const data = await documentService.getDocumentById(id);
        setDocument(data);
      } catch (error) {
        toast.error('Failed to fetch document details.');
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchDocumentDetails();
  }, [id]);

  // Fetch temporary Supabase signed URL
  useEffect(() => {
    if (!document?.data?.filePath) return;

    let cancelled = false;

    const fetchPdfUrl = async () => {
      try {
        setPdfUrlLoading(true);
        const response = await documentService.getDocumentFileUrl(id);

        if (!cancelled) {
          setPdfUrl(response.data.signedUrl);
        }
      } catch (error) {
        console.error("Failed to generate document URL:", error);

        if (!cancelled) {
          toast.error("Failed to load document preview.");
        }
      } finally {
        if (!cancelled) {
          setPdfUrlLoading(false);
        }
      }
    };

    fetchPdfUrl();

    return () => {
      cancelled = true;
    };
  }, [id, document?.data?.filePath]);

  // Helper function to get the full PDF URL
  const getPdfUrl = () => {
    if (!document?.data?.filePath) return null;

    const filePath = document.data.filePath;

    if (filePath.startsWith('http://') || filePath.startsWith('https://')) {
      return filePath;
    }

    const baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:8001';
    return `${baseUrl}${filePath.startsWith('/') ? '' : '/'}${filePath}`;
  };

  const renderContent = () => {
    if (loading) {
      return <Spinner />;
    }

    if (!document || !document.data || !document.data.filePath) {
      return <div className="text-center p-8">PDF not available.</div>;
    }

    if (pdfUrlLoading || !pdfUrl) {
      return <Spinner />;
    }

    return (
      <div className="relative bg-white z-1 border border-gray-300 rounded-lg overflow-hidden shadow-sm">
        <div className="flex items-center justify-between p-4 bg-gray-50 border-b border-gray-300">
          <span className="text-sm font-medium text-gray-700">Document Viewer</span>
          <a
            href={pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700 font-medium transition-colors"
          >
            <ExternalLink size={16} />
            Open in new tab
          </a>
        </div>

        <div className="bg-gray-100 p-1">
          <iframe
            src={pdfUrl}
            className="w-full h-[70vh] bg-white rounded border border-gray-300"
            title="PDF Viewer"
            frameBorder="0"
            style={{
              colorScheme: 'light',
            }}
          />
        </div>
      </div>
    );
  };

  const renderChat = () => {
    return <DocumentChatTab documentId={id} documentName={document?.data?.originalName} />
    // return "ChatInterface"
  };

  const renderAIActions = () => {
    return <AIActions />
    // return "AIActions"
  };

  const renderFlashcardsTab = () => {
    return <FlashcardManager documentId={id} />
    // return "FlashcardManager"
  };

  const renderQuizzesTab = () => {
    return <QuizManager documentId={id} />;
    // return "QuizManager"
  };

  const tabs = [
    { name: 'Content', label: 'Content', content: renderContent() },
    { name: 'Chat', label: 'Chat', content: renderChat() },
    { name: 'AI Actions', label: 'AI Actions', content: renderAIActions() },
    { name: 'Flashcards', label: 'Flashcards', content: renderFlashcardsTab() },
    { name: 'Quizzes', label: 'Quizzes', content: renderQuizzesTab() },
  ];

  if (loading) {
    return <Spinner />;
  }

  if (!document) {
    return <div className="text-center p-8">Document not found.</div>;
  }

  return (
    <div>
      <div className="z-5 mb-4">
        <Link to="/documents" className="inline-flex items-center gap-2 text-sm text-neutral-600 hover:text-neutral-900 transition-colors">
          <ArrowLeft size={16} />
          Back to Documents
        </Link>
      </div>
      <PageHeader title={document.data.originalName} />
      <Tabs tabs={tabs} activeTab={activeTab} setActiveTab={setActiveTab} />
    </div>

  );
};

export default DocumentDetailPage;