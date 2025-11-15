import React from 'react';

const createIcon = (path: React.ReactNode) => (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="currentColor"
    className="w-6 h-6"
    {...props}
  >
    {path}
  </svg>
);

export const VideoIcon = createIcon(
  <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z" />
);

export const ImageIcon = createIcon(
  <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z" />
);

export const MicIcon = createIcon(
  <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.49 6-3.31 6-6.72h-1.7z" />
);

export const BrainstormIcon = createIcon(
    <path d="M12 3v2c4.41 0 8 3.59 8 8s-3.59 8-8 8-8-3.59-8-8c0-2.04.78-3.9 2.08-5.3L4.62 6.26A9.957 9.957 0 002 13c0 5.52 4.48 10 10 10s10-4.48 10-10-4.48-10-10-10zm0 4c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6-2.69-6-6-6zm0 4c1.1 0 2 .9 2 2s-.9 2-2 2-2-.9-2-2 .9-2 2-2z" />
);

export const GithubIcon = createIcon(
  <path d="M12 1.27a11 11 0 00-3.48 21.46c.55.1.73-.24.73-.53v-1.84c-3.03.65-3.67-1.47-3.67-1.47a2.89 2.89 0 00-1.2-1.58c-1-.68.08-.67.08-.67a2.29 2.29 0 011.66 1.12 a2.33 2.33 0 003.2.92 a2.3 2.3 0 01.67-1.47c-2.45-.28-5.02-1.23-5.02-5.46a4.27 4.27 0 011.14-2.98 3.93 3.93 0 01.1-2.94s.93-.3 3.05 1.12a10.46 10.46 0 015.58 0c2.12-1.42 3.05-1.12 3.05-1.12a3.93 3.93 0 01.1 2.94 4.27 4.27 0 011.14 2.98c0 4.24-2.58 5.17-5.04 5.45a2.58 2.58 0 01.73 2v2.92c0 .29.18.63.73.53A11 11 0 0012 1.27z" />
);

export const DocumentIcon = createIcon(
  <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z" />
);

export const SendIcon = createIcon(
  <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
);

export const LoaderIcon = () => (
    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);

export const SparkleIcon = createIcon(
    <path d="M12 2.25c.34 0 .67.04 1 .11.23.05.46.12.68.21l.13.06c.48.22.93.5 1.34.84l.08.07c.86.72 1.5 1.63 1.88 2.65l.02.07c.18.49.3 1.01.36 1.54l.01.14v.3c0 .34-.04.67-.11 1-.05.23-.12.46-.21.68l-.06.13c-.22.48-.5.93-.84 1.34l-.07.08c-.72.86-1.63 1.5-2.65 1.88l-.07.02c-.49.18-1.01.3-1.54.36l-.14.01h-.3c-.34 0-.67-.04-1-.11-.23-.05-.46-.12-.68-.21l-.13-.06c-.48-.22-.93-.5-1.34-.84l-.08-.07c-.86-.72-1.5-1.63-1.88-2.65l-.02-.07c-.18-.49-.3-1.01-.36-1.54l-.01-.14v-.3c0-.34.04.67.11-1 .05-.23.12-.46.21-.68l.06-.13c.22.48.5-.93.84-1.34l.07-.08c.72-.86 1.63 1.5 2.65 1.88l.07-.02c.49-.18 1.01.3 1.54.36l.14-.01h.3zM12 7.25c-2.62 0-4.75 2.13-4.75 4.75S9.38 16.75 12 16.75s4.75-2.13 4.75-4.75S14.62 7.25 12 7.25z" />
);

export const UploadIcon = createIcon(
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-4-4V7a4 4 0 014-4h1.586A3 3 0 0111.172 3.5M16 12v4a4 4 0 01-4 4H7m0 0l3 3m-3-3l3-3" />
);

export const CodeIcon = createIcon(
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
);

export const AudioWaveIcon = createIcon(
    <path d="M3 10v4m3-6v8m3-10v12m3-10v8m3-6v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
);

export const MicOffIcon = createIcon(
    <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v.18l5.82 5.82zM4.27 3L3 4.27l6.01 6.01V11c0 1.66 1.33 3 2.99 3 .22 0 .44-.03.65-.08l1.66 1.66c-.71.33-1.5.52-2.31.52-2.76 0-5.3-2.1-5.3-5.1H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c.91-.13 1.77-.45 2.55-.9L19.73 21 21 19.73 4.27 3z"/>
);

export const StopCircleIcon = createIcon(
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z" />
);

export const DownloadIcon = createIcon(
    <path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM17 13l-5 5-5-5h3V9h4v4h3z" />
);

export const PlayIcon = createIcon(
    <path d="M8 5v14l11-7z" />
);

export const WarningIcon = createIcon(
    <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" />
);

export const CheckCircleIcon = createIcon(
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
);

export const FolderIcon = createIcon(
  <path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" />
);

export const FolderOpenIcon = createIcon(
  <path d="M20 6h-8l-2-2H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm0 12H4V8h16v10z"/>
);

export const TestTubeIcon = createIcon(
  <path d="M7 2v11.5a4.5 4.5 0 109 0V2H7zm7 11.5a2.5 2.5 0 01-5 0V4h5v9.5zM10 5h2v2h-2V5zm0 3h2v2h-2V8z" />
);

export const CopyIcon = createIcon(
  <path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/>
);

export const FileTextIcon = createIcon(
  <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zM12 18H8v-2h4v2zm4-4H8v-2h8v2zm0-4H8V8h8v2z"/>
);

export const GoogleDriveIcon = createIcon(
  <path d="M21.75 12.55l-4 6.92L14.23 12l-4.4 7.62L6.15 12l-4 6.92L.27 12.55 4.12 6h15.76l1.87 6.55zM9.12 8.08L6.82 12.08 4.52 8.08h4.6zm2.88 0L9.7 12.08 7.4 8.08h4.6zm2.88 0l2.3 4 2.3-4h-4.6z"/>
);

export const BuildIcon = createIcon(
  <path d="M22.7 19l-9.1-9.1c.9-2.3.4-5-1.5-6.9-2-2-5-2.4-7.4-1.3L9 6 6 9 1.6 4.7C.4 7.1.9 10.1 2.9 12.1c1.9 1.9 4.6 2.4 6.9 1.5l9.1 9.1c.4.4 1 .4 1.4 0l2.3-2.3c.5-.4.5-1.1.1-1.4z" />
);

export const RocketIcon = createIcon(
  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm3.41 14.59L12 13.17l-3.41 3.42-1.41-1.41L10.59 12 7.17 8.59l1.41-1.41L12 10.59l3.41-3.42 1.41 1.41L13.41 12l3.42 3.41-1.42 1.41z" />
);

export const CloseIcon = createIcon(
  <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41z" />
);

export const ChevronDownIcon = createIcon(
  <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z" />
);

export const ChevronUpIcon = createIcon(
  <path d="M7.41 15.41L12 10.83l4.59 4.58L18 14l-6-6-6 6 1.41 1.41z" />
);

export const StackBlitzIcon = createIcon(
  <path d="M7 2v11h3v9l7-12h-4l4-8H7z" />
);

export const VSCodeIcon = createIcon(
  <path d="M21.1,16.4l-6-10.4L13,2.6V2.5C13,2.2,12.8,2,12.5,2h-1c-0.3,0-0.5,0.2-0.5,0.5v0.1L8.9,6L2.9,16.4c-0.2,0.3,0,0.7,0.3,0.7h2.2c0.2,0,0.4-0.1,0.5-0.3l1.8-3.1h7.1l1.8,3.1c0.1,0.2,0.3,0.3,0.5,0.3h2.2C21.1,17.1,21.3,16.7,21.1,16.4z M12,11.3H7.4l2.3-4L12,11.3z"/>
);

export const JetBrainsIcon = createIcon(
  <path d="M2,2 L12,2 L12,12 L8,16 L12,12 L12,22 L2,12 L8,6 L2,12 L2,2 Z M18,6 L18,18 L12,12 L18,6 Z M22,12 L12,2 L22,12 Z M22,12 L12,22 L22,12 Z" fillRule="evenodd"/>
);