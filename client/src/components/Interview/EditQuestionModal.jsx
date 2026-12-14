import React, { useState } from 'react';
import { X, Sparkles, BookOpen, Check, HelpCircle } from 'lucide-react';

export const PRESET_PROBLEMS = [
  {
    id: 'reverse-linked-list',
    title: 'Reverse a Linked List',
    difficulty: 'Easy',
    timeLimit: 45,
    description: 'Given the head of a singly linked list, reverse the list, and return the reversed list. You must complete this algorithm in O(N) time and O(1) extra space.',
    exampleInput: 'head = [1, 2, 3, 4, 5]',
    exampleOutput: '[5, 4, 3, 2, 1]'
  },
  {
    id: 'two-sum',
    title: 'Two Sum',
    difficulty: 'Easy',
    timeLimit: 30,
    description: 'Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target. You may assume that each input has exactly one solution, and you may not use the same element twice.',
    exampleInput: 'nums = [2, 7, 11, 15], target = 9',
    exampleOutput: '[0, 1]'
  },
  {
    id: 'valid-parentheses',
    title: 'Valid Parentheses',
    difficulty: 'Easy',
    timeLimit: 25,
    description: 'Given a string s containing just the characters "(", ")", "{", "}", "[" and "]", determine if the input string is valid. Open brackets must be closed by the same type of brackets in the correct order.',
    exampleInput: 's = "()[]{}"',
    exampleOutput: 'true'
  },
  {
    id: 'longest-substring',
    title: 'Longest Substring Without Repeating Characters',
    difficulty: 'Medium',
    timeLimit: 40,
    description: 'Given a string s, find the length of the longest substring without repeating characters.',
    exampleInput: 's = "abcabcbb"',
    exampleOutput: '3'
  },
  {
    id: 'binary-search',
    title: 'Binary Search',
    difficulty: 'Easy',
    timeLimit: 20,
    description: 'Given an array of integers nums which is sorted in ascending order, and an integer target, write a function to search target in nums. If target exists, then return its index. Otherwise, return -1. You must write an algorithm with O(log n) runtime complexity.',
    exampleInput: 'nums = [-1, 0, 3, 5, 9, 12], target = 9',
    exampleOutput: '4'
  }
];

export default function EditQuestionModal({ isOpen, onClose, currentProblem, onSave }) {
  const [selectedPreset, setSelectedPreset] = useState(currentProblem?.id || 'custom');
  const [title, setTitle] = useState(currentProblem?.title || '');
  const [difficulty, setDifficulty] = useState(currentProblem?.difficulty || 'Easy');
  const [description, setDescription] = useState(currentProblem?.description || '');
  const [exampleInput, setExampleInput] = useState(currentProblem?.exampleInput || '');
  const [exampleOutput, setExampleOutput] = useState(currentProblem?.exampleOutput || '');

  if (!isOpen) return null;

  const handlePresetChange = (presetId) => {
    setSelectedPreset(presetId);
    if (presetId === 'custom') return;
    const found = PRESET_PROBLEMS.find(p => p.id === presetId);
    if (found) {
      setTitle(found.title);
      setDifficulty(found.difficulty);
      setDescription(found.description);
      setExampleInput(found.exampleInput);
      setExampleOutput(found.exampleOutput);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    onSave({
      id: selectedPreset === 'custom' ? `custom-${Date.now()}` : selectedPreset,
      title: title.trim(),
      difficulty,
      description: description.trim(),
      exampleInput: exampleInput.trim(),
      exampleOutput: exampleOutput.trim()
    });
    onClose();
  };

  return (
    <div 
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(8px)',
        zIndex: 10000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem'
      }}
    >
      <div 
        className="glass-panel animate-fade-in"
        style={{
          width: '100%',
          maxWidth: '650px',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '2rem',
          borderRadius: '16px',
          border: '1px solid rgba(255, 255, 255, 0.15)',
          backgroundColor: 'rgba(18, 20, 28, 0.98)',
          boxShadow: '0 25px 50px rgba(0, 0, 0, 0.7)',
          position: 'relative'
        }}
      >
        <button 
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '1.25rem',
            right: '1.25rem',
            background: 'transparent',
            border: 'none',
            color: 'var(--text-secondary, #94A3B8)',
            cursor: 'pointer',
            padding: '4px'
          }}
        >
          <X size={20} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
          <div style={{
            background: 'linear-gradient(135deg, #8B5CF6 0%, #3B82F6 100%)',
            padding: '6px',
            borderRadius: '8px',
            color: '#FFFFFF',
            display: 'flex'
          }}>
            <BookOpen size={18} />
          </div>
          <h2 style={{ fontSize: '1.35rem', color: '#FFFFFF', margin: 0 }}>
            Configure Interview Question
          </h2>
        </div>
        <p style={{ color: 'var(--text-secondary, #94A3B8)', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
          Select a standard technical question or draft your own custom problem. Changes will sync in real time to the candidate.
        </p>

        {/* Preset Selector */}
        <div style={{ marginBottom: '1.25rem' }}>
          <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '0.4rem', fontWeight: 600 }}>
            Choose from Question Bank
          </label>
          <select 
            className="input-field" 
            style={{ width: '100%', cursor: 'pointer', padding: '0.6rem' }}
            value={selectedPreset}
            onChange={(e) => handlePresetChange(e.target.value)}
          >
            <option value="custom">✏️ Custom Problem Statement</option>
            {PRESET_PROBLEMS.map(p => (
              <option key={p.id} value={p.id}>
                {p.title} ({p.difficulty})
              </option>
            ))}
          </select>
        </div>

        <form onSubmit={handleFormSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '0.35rem' }}>
                Question Title
              </label>
              <input 
                type="text" 
                className="input-field" 
                value={title} 
                onChange={(e) => setTitle(e.target.value)} 
                placeholder="e.g. Find Median from Data Stream"
                required 
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '0.35rem' }}>
                Difficulty
              </label>
              <select 
                className="input-field" 
                style={{ width: '100%', padding: '0.55rem' }}
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '0.35rem' }}>
              Problem Description & Constraints
            </label>
            <textarea 
              className="input-field" 
              rows={4}
              style={{ width: '100%', resize: 'vertical', lineHeight: '1.5' }}
              value={description} 
              onChange={(e) => setDescription(e.target.value)} 
              placeholder="Detailed explanation of the algorithm, input/output requirements, and complexity bounds..."
              required 
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '0.35rem' }}>
              Example Input
            </label>
            <input 
              type="text" 
              className="input-field" 
              value={exampleInput} 
              onChange={(e) => setExampleInput(e.target.value)} 
              placeholder="e.g. nums = [2, 7, 11, 15], target = 9"
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '0.35rem' }}>
              Example Output
            </label>
            <input 
              type="text" 
              className="input-field" 
              value={exampleOutput} 
              onChange={(e) => setExampleOutput(e.target.value)} 
              placeholder="e.g. [0, 1]"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
            <button 
              type="button" 
              className="btn-secondary" 
              onClick={onClose}
              style={{ padding: '0.6rem 1.25rem' }}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn-primary" 
              style={{ 
                padding: '0.6rem 1.5rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)'
              }}
            >
              <Check size={16} /> Save & Sync Question
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
