import React from 'react'
// import ReactDOM from 'react-dom';

import { withStyles } from '@material-ui/core/styles'
import { styles } from 'config/styles'
import { connect } from 'react-redux'
// import store from 'store';
import { noticesRef } from 'config/firebase'
import 'config/tags.css'
import { COMMENT } from 'constants/modal-types'
import moment from 'moment'

import Button from '@material-ui/core/Button'
import Dialog from '@material-ui/core/Dialog'
import DialogActions from '@material-ui/core/DialogActions'
import DialogContent from '@material-ui/core/DialogContent'
import DialogTitle from '@material-ui/core/DialogTitle'
import TextField from '@material-ui/core/TextField'

import { sendSlackMessage } from 'actions/helpers'
import { fetchNotices, getUserAttrs, removeNoticeReads } from 'actions/local'
import { handleModalChange, handleModalSubmit, handleTagAddition, handleTagDelete, hideModal, onUploadFile } from 'actions/modal'
import _ from 'lodash'

const mapStateToProps = (state) => {
  return {
    modalType: state.modal.modalType,
    modalProps: state.modal.modalProps,
    doc: state.modal.modalProps.doc,
    me: state.local.me,
    categories: state.const.noticeCategories,
    questions: state.local.questions,
    noticeReads: state.local.noticeReads
  }
}

const mapDispatchToProps = (dispatch) => {
  return {
    hideModal: () => dispatch(hideModal()),
    onUploadFile: (file, pathRef) => dispatch(onUploadFile(file, pathRef)),
    handleModalChange: _.debounce((target) => dispatch(handleModalChange(target)), 300),
    handleSelectChange: (target) => dispatch(handleModalChange(target)),
    handleModalSubmit: (doc, pathRef) => dispatch(handleModalSubmit(doc, pathRef)),
    handleTagDelete: (tag) => dispatch(handleTagDelete(tag)),
    handleTagAddition: (tag) => dispatch(handleTagAddition(tag)),
    getUserAttrs: _.debounce((userPath) => dispatch(getUserAttrs(userPath)), 1000),
    fetchNotices: (update) => dispatch(fetchNotices(update))
  }
}

class CommentModal extends React.Component {
  render() {
    const { modalProps, doc, classes } = this.props
    const comment = doc && doc.comment
    const canSubmit = Boolean(comment && (comment.uid || (comment.text && comment.text.trim())))

    return (
      <Dialog open={this.props.modalType === COMMENT} onClose={this.props.hideModal}>
        <DialogTitle>{modalProps.title ? modalProps.title : 'Add New Comment'}</DialogTitle>
        <DialogContent>
          <TextField
            id='text'
            label='Comment'
            defaultValue={doc && doc.comment && doc.comment.text ? doc.comment.text : null}
            className={classes.dialogField}
            multiline
            rows={5}
            onChange={(e) => {
              this.props.handleModalChange({
                id: 'comment',
                value: e.target.value
              })
            }}
          />
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              this.props.hideModal()
            }}
            color='secondary'
          >
            Cancel
          </Button>
          {modalProps.isUploading ? (
            <Button color='primary' disabled>
              Submit
            </Button>
          ) : (
            <Button
              disabled={!canSubmit}
              onClick={() => {
                const updatedComment = { ...doc.comment }
                const comments = { ...(doc.notice.comments || {}) }
                if (!updatedComment.text || !updatedComment.text.trim()) {
                  if (!updatedComment.uid) return
                  delete comments[updatedComment.uid]
                  this.props.handleModalSubmit({
                    doc: {
                      ...doc.notice,
                      comments
                    },
                    pathRef: noticesRef
                  })
                  this.props.fetchNotices(true)
                  return
                }

                const isNewComment = !updatedComment.uid
                if (isNewComment) updatedComment.uid = moment().format('x')
                comments[updatedComment.uid] = updatedComment

                sendSlackMessage(
                  {
                    text: `${this.props.me.name} has ${isNewComment ? 'added a new' : 'edited a'} comment.`
                  },
                  true
                )
                removeNoticeReads(doc.notice, this.props.noticeReads)
                this.props.handleModalSubmit({
                  doc: {
                    ...doc.notice,
                    comments
                  },
                  pathRef: noticesRef
                })
                this.props.fetchNotices(true)
              }}
              color='primary'
            >
              Submit
            </Button>
          )}
        </DialogActions>
      </Dialog>
    )
  }
}

export default withStyles(styles)(connect(mapStateToProps, mapDispatchToProps)(CommentModal))
