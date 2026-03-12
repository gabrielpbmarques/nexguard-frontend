export function formatTime(date: Date) {
    return date.toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    });
};

export function formatDate(date: Date) {
    return date.toLocaleDateString('pt-BR', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
};

export function timeAgo(date: Date) {
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays === 0) {
        const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));
        if (diffHours === 0) {
            const diffMinutes = Math.ceil(diffTime / (1000 * 60));
            if (diffMinutes === 0) {
                return 'Agora';
            }
            return `${diffMinutes} minuto${diffMinutes > 1 ? 's' : ''} atrás`;
        }
        return `${diffHours} hora${diffHours > 1 ? 's' : ''} atrás`;
    }
    return `${diffDays} dia${diffDays > 1 ? 's' : ''} atrás`;
};