import React from 'react';

/** Shows question text with line breaks and `code` parts. The text cannot be selected, to make copying it into another tool harder. */
export const QuestionText: React.FC<{ text: string }> = ({ text }) => (
  <h1 className="max-w-3xl text-[17px] font-semibold leading-relaxed text-gray-950 whitespace-pre-line break-words select-none [text-wrap:pretty] sm:text-lg sm:leading-relaxed">
    <InlineCode text={text} />
  </h1>
);

export const InlineCode: React.FC<{ text: string }> = ({ text }) => (
  <>
    {text.split(/(`[^`]+`)/g).map((part, i) =>
      part.length > 2 && part.startsWith('`') && part.endsWith('`') ? (
        <code key={i} className="rounded-sm bg-gray-100 px-1.5 py-0.5 font-mono text-[0.9em] font-medium text-gray-950 whitespace-pre-wrap break-words">
          {part.slice(1, -1)}
        </code>
      ) : (
        <React.Fragment key={i}>{part}</React.Fragment>
      )
    )}
  </>
);
