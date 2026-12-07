export interface AuthFormState {
  error: string | null;
  notice: string | null;
}

export const emptyAuthFormState: AuthFormState = { error: null, notice: null };
