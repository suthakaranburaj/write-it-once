// Written by scripts/api-types.mjs from the API docs of the server. Don't change it by hand.

export interface paths {
    "/api/v1/health": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Say whether the server and its database work */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description It worked. */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            success: boolean;
                            statusCode: number;
                            message: string;
                            data: components["schemas"]["Health"];
                            errors: {
                                field: string;
                                message: string;
                            }[];
                            /** Format: uuid */
                            requestId: string;
                        };
                    };
                };
                /** @description It did not work. The message says why, and errors names each wrong field. */
                default: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorAnswer"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Load one page of notes */
        get: {
            parameters: {
                query?: {
                    limit?: number;
                    cursor?: string;
                    sort?: string;
                    search?: string;
                    isPinned?: boolean;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description It worked. */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            success: boolean;
                            statusCode: number;
                            message: string;
                            data: components["schemas"]["Note"][];
                            errors: {
                                field: string;
                                message: string;
                            }[];
                            /** Format: uuid */
                            requestId: string;
                            meta: {
                                limit: number;
                                nextCursor: string | null;
                            };
                        };
                    };
                };
                /** @description It did not work. The message says why, and errors names each wrong field. */
                default: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorAnswer"];
                    };
                };
            };
        };
        put?: never;
        /** Save a new note */
        post: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": components["schemas"]["NoteCreate"];
                };
            };
            responses: {
                /** @description It worked. */
                201: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            success: boolean;
                            statusCode: number;
                            message: string;
                            data: components["schemas"]["Note"];
                            errors: {
                                field: string;
                                message: string;
                            }[];
                            /** Format: uuid */
                            requestId: string;
                        };
                    };
                };
                /** @description It did not work. The message says why, and errors names each wrong field. */
                default: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorAnswer"];
                    };
                };
            };
        };
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notes/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Load one note */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description It worked. */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            success: boolean;
                            statusCode: number;
                            message: string;
                            data: components["schemas"]["Note"];
                            errors: {
                                field: string;
                                message: string;
                            }[];
                            /** Format: uuid */
                            requestId: string;
                        };
                    };
                };
                /** @description It did not work. The message says why, and errors names each wrong field. */
                default: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorAnswer"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        /** Delete a note */
        delete: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description It worked. */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            success: boolean;
                            statusCode: number;
                            message: string;
                            data: null;
                            errors: {
                                field: string;
                                message: string;
                            }[];
                            /** Format: uuid */
                            requestId: string;
                        };
                    };
                };
                /** @description It did not work. The message says why, and errors names each wrong field. */
                default: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorAnswer"];
                    };
                };
            };
        };
        options?: never;
        head?: never;
        /** Change the fields that are sent */
        patch: {
            parameters: {
                query?: never;
                header?: never;
                path: {
                    id: string;
                };
                cookie?: never;
            };
            requestBody: {
                content: {
                    "application/json": components["schemas"]["NoteUpdate"];
                };
            };
            responses: {
                /** @description It worked. */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": {
                            success: boolean;
                            statusCode: number;
                            message: string;
                            data: components["schemas"]["Note"];
                            errors: {
                                field: string;
                                message: string;
                            }[];
                            /** Format: uuid */
                            requestId: string;
                        };
                    };
                };
                /** @description It did not work. The message says why, and errors names each wrong field. */
                default: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ErrorAnswer"];
                    };
                };
            };
        };
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        Health: {
            /** @enum {string} */
            status: "ok" | "down";
            project: string;
            /** @enum {string} */
            database: "ok" | "down";
        };
        ErrorAnswer: {
            success: boolean;
            statusCode: number;
            message: string;
            data: null;
            errors: {
                field: string;
                message: string;
            }[];
            /** Format: uuid */
            requestId: string;
        };
        Note: {
            /** Format: uuid */
            id: string;
            title: string;
            body: string | null;
            isPinned: boolean;
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
        };
        NoteCreate: {
            title: string;
            body?: string | null;
            isPinned?: boolean;
        };
        NoteUpdate: {
            title?: string;
            body?: string | null;
            isPinned?: boolean;
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export type operations = Record<string, never>;
