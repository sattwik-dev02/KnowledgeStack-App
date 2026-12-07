import axios from "axios";
import { BASE_URL } from "./apiPaths";

const axiosInstance = axios.create({
    baseURL: BASE_URL,
    timeout: 120000,
    headers: {
        Accept: "application/json",
    },
});

// Request Interceptor
axiosInstance.interceptors.request.use(
    (config) => {
        // Handle FormData requests (e.g. profile picture upload)
        if (
            typeof FormData !== "undefined" &&
            config.data instanceof FormData
        ) {
            // Remove any inherited Content-Type header.
            // Axios/browser will automatically set multipart/form-data
            // with the correct boundary.
            if (typeof config.headers?.delete === "function") {
                config.headers.delete("Content-Type");
            } else {
                delete config.headers["Content-Type"];
                delete config.headers["content-type"];
            }
        }

        // Attach authentication token
        const accessToken = localStorage.getItem("token");

        if (accessToken) {
            config.headers.Authorization = `Bearer ${accessToken}`;
        }

        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response Interceptor
axiosInstance.interceptors.response.use(
    (response) => {
        return response;
    },
    (error) => {
        if (error.response) {
            if (error.response.status === 500) {
                console.error("Server error. Please try again later.");
            }
        } else if (
            error.code === "ECONNABORTED" ||
            error.code === "ETIMEDOUT"
        ) {
            console.error("Request timeout. Please try again.");
        } else if (!error.response) {
            console.error("Unable to connect to the server.");
        }

        return Promise.reject(error);
    }
);

export default axiosInstance;