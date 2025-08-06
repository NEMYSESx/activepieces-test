
const stateStore = new Map<string, number>();

export async function saveState(state: string): Promise<void> {
    stateStore.set(state, Date.now());
}

export async function isStateValid(state: string): Promise<boolean> {
    return stateStore.has(state);
}

export async function deleteState(state: string): Promise<void> {
    stateStore.delete(state);
}