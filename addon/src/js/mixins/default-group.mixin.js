
import * as Groups from '/js/groups.js';

export default {
    data() {
        return {
            openEditDefaultGroup: false,
        };
    },
    methods: {
        openDefaultGroup() {
            ({defaultGroup: this.defaultGroup} = Groups.getDefaults());

            this.openEditDefaultGroup = true;
        },

        saveDefaultGroup(changes) {
            this.openEditDefaultGroup = false;

            if (Object.keys(changes).length) {
                this.sendMessageModule('Groups.updateDefault', changes);
            }
        },
    },
}
