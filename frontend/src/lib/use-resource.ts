import { useEffect, useState } from "react";
import { errorMessage } from "./api";

type Resource<T> = { data?: T; error?: string };
export function useResource<T>(load: (signal: AbortSignal) => Promise<T>) {
    const [state, setState] = useState<{
        load: typeof load;
        result: Resource<T>;
    }>();
    useEffect(() => {
        const request = new AbortController();
        load(request.signal).then(
            (data) => {
                if (!request.signal.aborted)
                    setState({ load, result: { data } });
            },
            (error) => {
                if (!request.signal.aborted)
                    setState({ load, result: { error: errorMessage(error) } });
            },
        );
        return () => request.abort();
    }, [load]);
    return state?.load === load ? state.result : {};
}
