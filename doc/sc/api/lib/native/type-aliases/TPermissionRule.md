[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / TPermissionRule

# Type Alias: TPermissionRule

> **TPermissionRule** = `string` \| \{ `allow`: `string`; `scope?`: [`IPermissionScope`](../interfaces/IPermissionScope.md); \} \| \{ `deny`: `string`; `scope?`: [`IPermissionScope`](../interfaces/IPermissionScope.md); \}

Defined in: [lib/native.ts:43](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L43)

宿主权限规则：支持点分简写字符串（如 net.*、root）或带范围的对象
