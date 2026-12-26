import React from 'react';

/** Shows question text with line breaks and `code` parts. */
export const QuestionText: React.FC<{ text: string }> = ({ text }) => (
  <h2 className="text-base sm:text-lg font-semibold text-gray-900 leading-relaxed select-none whitespace-pre-line">
    <InlineCode text={text} />
  </h2>
);

export const InlineCode: React.FC<{ text: string }> = ({ text }) => (
  <>
    {text.split(/(`[^`]+`)/g).map((part, i) =>
      part.length > 2 && part.startsWith('`') && part.endsWith('`') ? (
        <code key={i} className="font-mono text-[0.92em] font-medium bg-gray-100 text-gray-900 px-1.5 py-0.5 rounded whitespace-pre-wrap break-words">
          {part.slice(1, -1)}
        </code>
      ) : (
        <React.Fragment key={i}>{part}</React.Fragment>
      )
    )}
  </>
);
