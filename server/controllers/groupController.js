const { supabaseAdmin } = require('../config/db');
const { sendSuccess, sendError } = require('../utils/apiResponse');

const getGroups = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { data, error } = await supabaseAdmin
      .from('transaction_groups')
      .select('*')
      .eq('user_id', userId)
      .order('name', { ascending: true });

    if (error) throw error;
    return sendSuccess(res, 'Groups retrieved', { groups: data });
  } catch (err) {
    next(err);
  }
};

const createGroup = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { name } = req.body;

    const { data, error } = await supabaseAdmin
      .from('transaction_groups')
      .insert({ user_id: userId, name })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') return sendError(res, 'Group with this name already exists', 409);
      throw error;
    }

    return sendSuccess(res, 'Group created', { group: data }, 201);
  } catch (err) {
    next(err);
  }
};

const deleteGroup = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    await supabaseAdmin
      .from('transactions')
      .update({ group_id: null })
      .eq('group_id', id)
      .eq('user_id', userId);

    const { error } = await supabaseAdmin
      .from('transaction_groups')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw error;
    return sendSuccess(res, 'Group deleted');
  } catch (err) {
    next(err);
  }
};

module.exports = { getGroups, createGroup, deleteGroup };
