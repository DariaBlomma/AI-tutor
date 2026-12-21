import { useMemo } from 'react';
import type { JSX } from 'react';
import { parseRichText } from '@/shared/utils';
import type { RichTextNode } from '@/shared/types';
import type { BaseRichTextViewerProps } from './types';
import styles from './BaseRichTextViewer.module.scss';

// Показ rich-text без innerHTML: дерево из parseRichText собирается в React-элементы.
// Текст экранируется React, разрешены только теги редактора, атрибутов у них нет.
export function BaseRichTextViewer({ value, className }: BaseRichTextViewerProps): JSX.Element | null {
    const nodes = useMemo(() => parseRichText(value), [value]);

    if (!nodes.length) return null;

    return (
        <div className={[styles.content, className].filter(Boolean).join(' ')}>{renderNodes(nodes)}</div>
    );
}

function renderNodes(nodes: RichTextNode[]): Array<JSX.Element | string> {
    return nodes.map(renderNode);
}

function renderNode(node: RichTextNode, key: number): JSX.Element | string {
    if (node.type === 'text') return node.text;
    if (node.tag === 'br') return <br key={key} />;
    if (node.tag === 'span' && node.color) {
        return (
            <span key={key} style={{ color: node.color }}>
                {renderNodes(node.children)}
            </span>
        );
    }

    const Tag = node.tag;
    return <Tag key={key}>{renderNodes(node.children)}</Tag>;
}
