/** Says whether this Node.js version can run the project, and what to install when it can't. */
export function checkNodeVersion(version) {
  const [major, minor] = version.split('.').map(Number);
  return {
    isSupported: (major === 22 && minor >= 20) || major === 24 || major >= 26,
    line: `This project needs Node.js 22.20 or newer (not 23 or 25). You have ${version}. Install version 26 from https://nodejs.org`,
  };
}
