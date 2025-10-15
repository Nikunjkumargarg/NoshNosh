const roles = {
    admin: {
        canAccess: ['home', 'devices', 'cookings', 'errors', 'replacement', 'analytics', 'deviceStatus', 'inventory'],
    },
    support: {
        canAccess: ['home', 'devices', 'deviceStatus', 'cookings', 'inventory'],
    },
    service: {
        canAccess: ['serviceHome', 'devices', 'deviceStatus', 'cookings', 'inventory'],
    },
    diagnosis: {
        canAccess: ['diagnosisHome', 'devices', 'cookings', 'deviceStatus', 'inventory'],
    }
};

export const canAccess = (role, route) => {
    if (!roles[role]) return false;
    return roles[role].canAccess.includes(route);
};

export default roles;
