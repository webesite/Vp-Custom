export const brandStyle = (color: string) => (color ? ({ ["--color-brand" as string]: color } as React.CSSProperties) : undefined);
