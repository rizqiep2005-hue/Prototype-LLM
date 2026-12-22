export interface Session {
    budget? : number;
    province? : string;
    preferences: string[];
}

const sessions = new Map<string, Session>();

export function getSession(id: string): Session {
    let session = sessions.get(id);
    if (!session) {
        session = { preferences: [] };
        sessions.set(id, session);
    }
    return session;
}

export function setBudget(id: string, amount: number) : void {
    if(!Number.isFinite(amount) || amount <= 0) {
        throw new Error("Anggaran harus berupa angka lebih dari 0");
    }
    const session = getSession(id);
    session.budget = amount;
}   

export function getBudgetLimit(id: string): number | undefined {
  const session = getSession(id);
  return session.budget;
}