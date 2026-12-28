<script>
import contextMenu from './context-menu.vue';
import * as Containers from '/js/containers.js';
import * as Tabs from '/js/tabs.js';

export default {
    components: {
        'context-menu': contextMenu,
    },
    data() {
        return {
            containers: [],
        };
    },
    methods: {
        open(...args) {
            const [, {group}] = args;

            // the containers a new tab of the group stays in (docs/DESIGN-GROUPS.md §9)
            const containers = Object.values(Containers.query({temporaryContainer: true}))
                .filter(({cookieStoreId}) => Tabs.getCookieStoreIdForNew({cookieStoreId}, group) === cookieStoreId);

            this.containers = Object.freeze(containers);

            this.$refs.contextMenu.open(...args);
        },
    },
};

</script>

<template>
<context-menu ref="contextMenu">
    <template v-slot="{data}">
        <ul v-if="data" class="is-unselectable">
            <li
                v-for="container in containers" :key="container.cookieStoreId"
                @click="$emit('add', data.group, container.cookieStoreId)"
                >
                <figure :class="`image is-16x16 userContext-icon identity-icon-${container.icon} identity-color-${container.color}`"></figure>
                <span v-text="container.name"></span>
            </li>
        </ul>
    </template>
</context-menu>
</template>
