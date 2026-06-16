import { memo, useMemo } from 'react';
import styles from './text.module.css';
export const EffectText = memo((props: { text: string }) => {
    const { text } = props;
    const textNode = useMemo(() => {
        return text.split('').map((char, index) => <span key={`${index}${char}`}>{char}</span>);
    }, [text]);
    return <div className={styles.effectText}>{textNode}</div>;
});
export default EffectText;
