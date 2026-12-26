// ====================================================================
// IMPORTANT: paste the address of your deployed HealthChain contract here.
// (Remix -> Deployed Contracts -> copy icon next to "HEALTHCHAIN AT 0x...")
// If you restart Ganache and redeploy, this address may change.
// ====================================================================
export const CONTRACT_ADDRESS = "0x9b1f7F645351AF3631a656421eD2e40f2802E6c0";

export const REQUIRED_CHAIN_ID = 1337; // Ganache

export const ABI = [
  "function admin() view returns (address)",
  "function doctors(address) view returns (string name, string hospital, string specialty, bool verified)",
  "function addDoctor(address _doctor, string _name, string _hospital, string _specialty)",
  "function registerPatient(string _name, string _bloodGroup, string _allergies)",
  "function getMyCode() view returns (bytes32)",
  "function requestAccess(bytes32 _code, bool _canWrite)",
  "function approveAccess(uint256 _index, uint256 _minutes)",
  "function revokeAccess(uint256 _index)",
  "function addRecord(address _patient, string _disease, string _medicine)",
  "function getRecords(address _patient) view returns (tuple(address doctor, string doctorName, string hospital, string specialty, string disease, string medicine, uint256 timestamp)[])",
  "function getPatientInfo(address _patient) view returns (string, string, string)",
  "function getMyRequests() view returns (tuple(address doctor, bool canWrite, bool approved, uint256 expiry)[])",
  "function getMyLogs() view returns (tuple(address doctor, string action, uint256 timestamp)[])",
];
