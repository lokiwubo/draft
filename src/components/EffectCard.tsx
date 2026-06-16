import styles from './card.module.css';
export const EffectCard = (props: {
    children: React.ReactNode; // 你可以在这里定义你的组件属性
}) => {
    const { children } = props; // 解构 props 中的 children 属性
    return <div className={styles.effectCard}>{children}</div>;
};
export default EffectCard;
