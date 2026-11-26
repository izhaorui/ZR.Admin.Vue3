<template>
  <div>
    <el-tabs v-model="activeName" tab-position="top">
      <el-tab-pane label="基本信息" name="basic">
        <basic-info-form ref="basicInfo" :info="info" />
      </el-tab-pane>
      <el-tab-pane label="生成信息" name="genInfo">
        <gen-info-form ref="genInfo" :info="info" :tables="tables" :columns="columns" />
      </el-tab-pane>
      <el-tab-pane label="字段信息" name="cloum">
        <el-alert type="success"
          >查看文档：<a target="_blank" href="http://www.izhaorui.cn/doc/backend/code.html">https://www.izhaorui.cn/doc/backend/code.html</a>
        </el-alert>
        <el-table
          class="gen-table"
          ref="dragTableRef"
          v-loading="loading"
          :data="columns"
          row-key="columnId"
          min-height="80px"
          :max-height="tableHeight">
          <el-table-column label="#" type="index" class-name="allowDrag" width="60" fixed />
          <el-table-column label="字段列名" prop="columnName" :show-overflow-tooltip="true" width="90" fixed />
          <el-table-column label="字段描述" fixed width="120">
            <template #default="scope">
              <el-input v-model="scope.row.columnComment" :ref="setColumnsRef" @keydown="nextFocus(scope.row, scope.$index, $event)"> </el-input>
            </template>
          </el-table-column>
          <el-table-column label="物理类型" prop="columnType" :show-overflow-tooltip="true" width="90" />
          <el-table-column label="C#类型" width="100">
            <template #default="scope">
              <el-select v-model="scope.row.csharpType">
                <el-option label="int" value="int" />
                <el-option label="long" value="long" />
                <el-option label="string" value="string" />
                <el-option label="double" value="double" />
                <el-option label="decimal" value="decimal" />
                <el-option label="DateTime" value="DateTime" />
                <el-option label="bool" value="bool" />
              </el-select>
            </template>
          </el-table-column>
          <el-table-column label="C#属性" width="100">
            <template #default="scope">
              <el-input v-model="scope.row.csharpField"></el-input>
            </template>
          </el-table-column>
          <el-table-column label="必填" width="70" align="center">
            <template #default="scope">
              <!-- <el-checkbox v-model="scope.row.isRequired"></el-checkbox> -->
              <el-switch v-model="scope.row.isRequired" />
            </template>
          </el-table-column>
          <el-table-column label="验证规则" align="center" label-class-name="text-warning" min-width="300">
            <template #header>
              <span>
                <el-tooltip content="字段校验规则，生成前后端一致的验证代码" placement="top">
                  <el-icon :size="14"><questionFilled /></el-icon>
                </el-tooltip>
                验证规则
              </span>
            </template>
            <el-table-column label="类型" width="88" align="center">
              <template #default="scope">
                <el-select v-model="scope.row.validationType" clearable placeholder="无" style="width: 100%">
                  <el-option label="邮箱" value="Email" />
                  <el-option label="手机" value="Phone" />
                  <el-option label="身份证" value="IdCard" />
                  <el-option label="URL" value="Url" />
                  <el-option label="正则" value="Regex" />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="表达式/范围" min-width="230" align="center">
              <template #default="scope">
                <el-input v-if="scope.row.validationType === 'Regex'" v-model="scope.row.regexPattern" placeholder="正则表达式" />
                <div v-else-if="['int', 'long', 'decimal', 'double'].includes(scope.row.csharpType)" class="gen-range">
                  <el-input-number v-model="scope.row.validationMin" placeholder="最小" class="gen-range-item" controls-position="right" />
                  <span class="gen-range-sep">~</span>
                  <el-input-number v-model="scope.row.validationMax" placeholder="最大" class="gen-range-item" controls-position="right" />
                </div>
                <el-input-number
                  v-else-if="scope.row.csharpType === 'string'"
                  v-model="scope.row.validationMinLength"
                  :min="1"
                  placeholder="最小长度"
                  style="width: 100%"
                  controls-position="right" />
              </template>
            </el-table-column>
          </el-table-column>
          <el-table-column label="前端" align="center" label-class-name="text-info">
            <template #header>
              <span>
                <el-tooltip content="前端表单会显示所有列，如不需要请手动删除即可" placement="top">
                  <el-icon :size="15">
                    <questionFilled />
                  </el-icon>
                </el-tooltip>
                前端
              </span>
            </template>
            <el-table-column label="列表" width="60" align="center">
              <template #default="scope">
                <el-checkbox v-model="scope.row.isList"></el-checkbox>
              </template>
            </el-table-column>
            <el-table-column label="表单" width="60" align="center">
              <template #default="scope">
                <el-checkbox v-model="scope.row.isEdit" :disabled="info.tplCategory == 'select'"></el-checkbox>
              </template>
            </el-table-column>
            <el-table-column label="排序" width="60" align="center">
              <template #default="scope">
                <el-checkbox
                  v-model="scope.row.isSort"
                  :disabled="scope.row.htmlType == 'imageUpload' || scope.row.htmlType == 'fileUpload'"></el-checkbox>
              </template>
            </el-table-column>
          </el-table-column>
          <el-table-column label="后端" align="center" label-class-name="text-hotpink">
            <!-- <el-table-column label="插入" width="60" align="center" v-if="info.tplCategory != 'select'">
              <template #default="scope">
                <el-checkbox v-model="scope.row.isInsert" :disabled="scope.row.isIncrement"></el-checkbox>
              </template>
            </el-table-column> -->
            <!-- <el-table-column label="编辑" width="60" align="center" v-if="info.tplCategory != 'select'">
              <template #default="scope">
                <el-checkbox v-model="scope.row.isEdit" :disabled="scope.row.isPk || scope.row.isIncrement"></el-checkbox>
              </template>
            </el-table-column> -->
            <el-table-column label="自动填充" width="104" align="center">
              <template #header>
                <span>
                  <el-tooltip content="如果数据库有默认值，选择后会自动插入默认值" placement="top">
                    <el-icon :size="15">
                      <questionFilled />
                    </el-icon>
                  </el-tooltip>
                  自动填充
                </span>
              </template>
              <template #default="scope">
                <el-select v-model="scope.row.autoFillType" style="width: 70px">
                  <el-option label=" " :value="0" />
                  <el-option label="插入" :value="1" />
                  <el-option label="编辑" :value="2" />
                  <el-option label="插入编辑" :value="3" />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="导出" width="60" align="center">
              <template #default="scope">
                <el-checkbox v-model="scope.row.isExport"> </el-checkbox>
              </template>
            </el-table-column>
          </el-table-column>
          <el-table-column label="查询" align="center" label-class-name="text-green">
            <el-table-column label="查询" width="60" align="center">
              <template #default="scope">
                <el-checkbox v-model="scope.row.isQuery" :disabled="scope.row.htmlType == 'imageUpload' || scope.row.htmlType == 'fileUpload'">
                </el-checkbox>
              </template>
            </el-table-column>
            <el-table-column label="查询方式" width="110" align="center">
              <template #default="scope">
                <el-select v-model="scope.row.queryType" style="width: 80px" :disabled="scope.row.htmlType == 'datetime'" v-if="scope.row.isQuery">
                  <el-option label="=" value="EQ" />
                  <el-option label="!=" value="NE" />
                  <el-option label=">" value="GT" />
                  <el-option label=">=" value="GTE" />
                  <el-option label="<" value="LT" />
                  <el-option label="<=" value="LTE" />
                  <el-option label="LIKE" value="LIKE" />
                  <el-option label="BETWEEN" value="BETWEEN" />
                </el-select>
              </template>
            </el-table-column>
          </el-table-column>

          <el-table-column label="表单显示类型" width="152">
            <template #default="scope">
              <el-select v-model="scope.row.htmlType" style="width: 120px">
                <el-option label="文本框" value="input" />
                <el-option label="数字框" value="inputNumber" />
                <el-option label="文本域" value="textarea" />
                <el-option label="下拉框" value="select" />
                <el-option label="下拉框多选" value="selectMulti" />
                <el-option label="单选框" value="radio" />
                <el-option label="复选框" value="checkbox" />
                <el-option label="日期时间范围控件" value="datetime" />
                <el-option label="日期范围控件" value="datePicker" />
                <el-option label="图片上传" value="imageUpload" />
                <el-option label="文件上传" value="fileUpload" />
                <el-option label="富文本控件" value="editor" />
                <el-option label="自定义输入框" value="customInput" />
                <el-option label="下拉单选组合" title="查询下拉,表单单选" value="selectRadio" />
                <el-option label="颜色选择器" value="colorPicker" />
                <el-option label="月份选择器(查询)" value="month" />
                <el-option label="switch开关" value="switch" />
                <el-option label="slider滑块" value="slider" />
              </el-select>
            </template>
          </el-table-column>
          <el-table-column label="字典类型" min-width="140">
            <template #default="scope">
              <el-select
                style="width: 110px"
                v-model="scope.row.dictType"
                clearable
                filterable
                placeholder="请选择字典类型"
                v-if="
                  scope.row.htmlType == 'selectMulti' ||
                  scope.row.htmlType == 'select' ||
                  scope.row.htmlType == 'radio' ||
                  scope.row.htmlType == 'checkbox' ||
                  scope.row.htmlType == 'selectRadio'
                ">
                <el-option v-for="dict in dictOptions" :key="dict.dictType" :label="dict.dictName" :value="dict.dictType">
                  <span style="float: left">
                    {{ dict.dictName }}
                    <span style="color: #8492a6; font-size: 13px"> ({{ dict.dictType }}) </span>
                  </span>
                  <span style="float: right; color: #8492a6; font-size: 13px">
                    <el-button text icon="plus" @click="showDictData(dict)"></el-button>
                  </span>
                </el-option>
                <template #footer>
                  <el-button @click="handleAddDict">添加字典</el-button>
                </template>
              </el-select>
            </template>
          </el-table-column>
          <el-table-column label="备注" align="center" width="150">
            <template #default="scope">
              <el-input type="textarea" v-model="scope.row.remark"> </el-input>
            </template>
          </el-table-column>
        </el-table>
        <div style="font-size: 12px; color: #8492a6">提示：拖动单元格可排序</div>
      </el-tab-pane>
    </el-tabs>
    <footer class="mt20" style="text-align: center">
      <el-button type="primary" icon="check" :loading="submitLoading" @click="submitForm()">提交</el-button>
      <el-button type="success" icon="refresh" @click="handleQuery()">刷新</el-button>
      <el-button icon="back" @click="close()">返回</el-button>
    </footer>

    <el-dialog v-model="dictDataVisible" draggable width="60%" :lock-scroll="false">
      <dict-data v-model:dictId="dictId"></dict-data>
    </el-dialog>
    <dictForm ref="dictFormRef" @success="getDictType()"></dictForm>
  </div>
</template>
<script setup name="genedit">
import dictForm from '@/views/components/form/dictForm.vue'
import dictData from '@/views/components/dictData.vue'
import { updateGenTable, getGenTable } from '@/api/tool/gen'
import { listType } from '@/api/system/dict/type'
import basicInfoForm from './basicInfoForm'
import genInfoForm from './genInfoForm'
import { useRoute } from 'vue-router'
import Sortable from 'sortablejs'
const dictFormRef = ref()
// 选中选项卡的 name
const activeName = ref('basic')
// 表格的高度
const tableHeight = ref(document.documentElement.scrollHeight - 275 + 'px')
// 表信息
const tables = ref([])
// 表列信息
const columns = ref([])
// 字典信息
const dictOptions = ref([])
// 表详细信息
const info = ref({})
const loading = ref(true)
const dragTableRef = ref()
const route = useRoute()
const { proxy } = getCurrentInstance()
const submitLoading = ref(false)
function handleQuery() {
  const tableId = route.query && route.query.tableId

  if (tableId) {
    // 获取表详细信息
    getGenTable(tableId).then((res) => {
      loading.value = false
      columns.value = res.data.info.columns
      info.value = { ...res.data.info, ...res.data.info.options }
      tables.value = res.data.tables // 子表
    })
  }
}
/** 提交按钮 */
function submitForm() {
  submitLoading.value = true
  const basicForm = proxy.$refs.basicInfo.$refs.basicInfoForm
  const genForm = proxy.$refs.genInfo.$refs.genInfoForm

  Promise.all([basicForm, genForm].map(getFormPromise)).then((res) => {
    const validateResult = res.every((item) => !!item)

    if (validateResult) {
      const genTable = Object.assign({}, info.value)
      genTable.columns = columns.value
      genTable.params = info.value //单独赋值给额外参数

      updateGenTable(genTable)
        .then((res) => {
          proxy.$modal.msgSuccess(res.msg)
          if (res.code === 200) {
            close()
          }
        })
        .catch(() => {
          submitLoading.value = false
        })
    } else {
      submitLoading.value = false
      proxy.$modal.msgError('表单校验未通过，请重新检查提交内容')
    }
  })
}

function getFormPromise(form) {
  return new Promise((resolve) => {
    form.validate((res) => {
      resolve(res)
    })
  })
}
function getDictType() {
  /** 查询字典下拉列表 */
  listType({ pageSize: 100 }).then((response) => {
    dictOptions.value = response.data.result
  })
}
function handleAddDict() {
  proxy.$refs.dictFormRef.handleAdd()
}
getDictType()
/** 关闭按钮 */
function close() {
  const obj = {
    path: '/tool/gen',
    query: { t: Date.now(), pageNum: route.query.pageNum }
  }
  proxy.$tab.closeOpenPage(obj)
}

/*************** table column  回车代码 start*************/
// 动态ref设置值
const columnRefs = ref([])
const setColumnsRef = (el) => {
  if (el) {
    columnRefs.value.push(el)
  }
}

// 回车到下一行
function nextFocus(row, index, e) {
  var length = columnRefs.value.length
  var keyCode = e.keyCode || e.which || e.charCode
  if (keyCode === 13) {
    if (length - 1 == index) {
      console.log('到最后一行了')
    } else {
      columnRefs.value[index + 1].focus()
    }
  }
}
/*************** table column  回车代码 end *************/
// 拖动排序
const tableSort = () => {
  const tbody = document.querySelector('.el-table__body > tbody')

  Sortable.create(tbody, {
    dragClass: 'sortable-ghost',
    onEnd: (evt) => {
      const targetRow = columns.value.splice(evt.oldIndex, 1)[0]
      columns.value.splice(evt.newIndex, 0, targetRow)
      for (const index in columns.value) {
        columns.value[index].sort = parseInt(index) + 1
      }
    }
  })
}
const dictId = ref()
const dictDataVisible = ref(false)
function showDictData(row) {
  dictId.value = row.dictId
  dictDataVisible.value = true
}
onMounted(() => {
  tableSort()
})

handleQuery()
</script>
<style>
.sortable-ghost {
  background: burlywood;
}
/* 代码生成-字段信息表：压缩单元格左右内边距，验证规则区域按可用宽度自适应 */
.el-table.gen-table .cell {
  padding: 0 6px;
}
.gen-table .gen-range {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
}
.gen-table .gen-range .gen-range-item {
  flex: 1 1 0;
  width: auto;
  min-width: 0;
}
.gen-table .gen-range-sep {
  flex: none;
  color: var(--el-text-color-secondary);
}
</style>
