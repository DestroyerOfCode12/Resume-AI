import React, { useState, KeyboardEvent } from 'react';
import { X } from 'lucide-react';

interface TagInputProps {
  tags: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
}

export const TagInput: React.FC<TagInputProps> = ({ tags, onChange, placeholder = 'Add item...' }) => {
  const [input, setInput] = useState('');

  const addTag = (val: string) => {
    const cleaned = val.trim();
    if (cleaned && !tags.includes(cleaned)) {
      const newTags = [...tags, cleaned];
      onChange(newTags);
    }
    setInput('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(input);
    } else if (e.key === 'Backspace' && !input && tags.length > 0) {
      e.preventDefault();
      removeTag(tags.length - 1);
    }
  };

  const removeTag = (indexToRemove: number) => {
    onChange(tags.filter((_, i) => i !== indexToRemove));
  };

  return (
    <div className="flex flex-wrap gap-2 p-2 bg-[#0D0F17] border border-[#252A3D] focus-within:border-[#6366F1] rounded-xl min-h-[44px] transition-colors duration-200">
      {tags.map((tag, idx) => (
        <span
          key={`${tag}-${idx}`}
          className="flex items-center gap-1.5 px-2.5 py-1 bg-[#1C2030] text-[#F1F5F9] text-xs font-medium rounded-lg border border-[#252A3D] group transition-all"
        >
          {tag}
          <button
            type="button"
            onClick={() => removeTag(idx)}
            className="text-[#94A3B8] hover:text-[#EF4444] rounded-full transition-colors p-0.5"
            aria-label={`Remove ${tag}`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </span>
      ))}
      <input
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={() => addTag(input)}
        placeholder={tags.length === 0 ? placeholder : ''}
        className="flex-1 min-w-[120px] bg-transparent text-[#F1F5F9] text-xs outline-none py-1 px-1 placeholder-[#94A3B8]"
      />
    </div>
  );
};
