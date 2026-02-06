interface StatusBadgeProps {
  online: boolean;
  size?: number;
}

export function StatusBadge({ online, size = 12 }: StatusBadgeProps) {
  return (
    <div
      style={{
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: size,
        height: size,
        borderRadius: '50%',
        background: online ? '#22c55e' : '#9ca3af',
        border: '2px solid #fff',
      }}
    />
  );
}
